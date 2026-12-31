import * as apoio from './apoio';
import { api, base, bucha, cobrirRotas, db, http, outra, PREFIXO_BASE, preparar, SENHA, sufixo, token, tokenAdmin, tokenCarla, tokenOutra, tokenRicardo } from './apoio';

describe('acesso, auditoria, notificações e parâmetros', () => {
  preparar();

  let perfilBase: string;
  let perfilOutra: string;
  let usuarioBase: string;
  let notificacaoBase: string;

  beforeAll(async () => {
    const perfil = (tenantId: string) => db.perfil.findFirstOrThrow({ where: { tenantId, nome: 'Recepção' } });
    perfilBase = (await perfil(base.tenantId)).id;
    perfilOutra = (await perfil(outra.tenantId)).id;
    usuarioBase = (await db.usuario.findUniqueOrThrow({ where: { email: base.emails.orcamentista } })).id;
    const marina = await db.usuario.findUniqueOrThrow({ where: { email: base.emails.gestor } });
    notificacaoBase = (await db.notificacao.findFirstOrThrow({ where: { tenantId: base.tenantId, usuarioId: marina.id } })).id;
  });

  cobrirRotas([
    { rota: 'GET /auth/me', acesso: 'livre' },
    { rota: 'POST /auth/trocar-senha', acesso: 'livre', corpo: () => ({ senhaAtual: 'x', novaSenha: 'Oficina2026Forte' }), invalido: { senhaAtual: 1 } },
    { rota: 'GET /usuarios' },
    { rota: 'GET /usuarios/opcoes', acesso: 'livre' },
    {
      rota: 'POST /usuarios',
      corpo: () => ({ nome: 'Novo', email: `novo@a-${sufixo}.test`, perfilId: perfilBase }),
      invalido: { nome: 'Novo', email: 'sem-arroba', perfilId: 'x' },
      corpoAlheio: () => ({ nome: 'Intruso', email: `intruso@b-${sufixo}.test`, perfilId: perfilBase })
    },
    { rota: 'GET /usuarios/:id', ids: () => [usuarioBase] },
    { rota: 'PATCH /usuarios/:id', ids: () => [usuarioBase], corpo: () => ({ nome: 'Trocado' }), invalido: { ativo: 'sim' } },
    { rota: 'POST /usuarios/:id/redefinir-senha', ids: () => [usuarioBase] },
    { rota: 'GET /perfis' },
    { rota: 'POST /perfis', corpo: () => ({ nome: 'Perfil novo', permissoes: ['painel.visualizar'] }), invalido: { nome: 'Sem lista', permissoes: 'tudo' } },
    { rota: 'PATCH /perfis/:id', ids: () => [perfilBase], corpo: () => ({ permissoes: ['painel.visualizar'] }), invalido: { permissoes: [1] } },
    { rota: 'GET /permissoes', acesso: 'livre' },
    { rota: 'GET /auditoria' },
    { rota: 'GET /notificacoes', acesso: 'livre' },
    { rota: 'POST /notificacoes/ler-todas', acesso: 'livre', alheio: null },
    { rota: 'POST /notificacoes/:id/ler', acesso: 'livre', ids: () => [notificacaoBase] },
    { rota: 'GET /parametros', acesso: 'livre' },
    { rota: 'PATCH /parametros', corpo: () => ({ nomeEmpresa: 'Outro nome' }), invalido: { validadeOrcamentoDias: 0 } }
  ]);

  describe('auth', () => {
    it('entra e devolve o usuário', async () => {
      const r = await http().post('/api/v1/auth/login').send({ email: base.emails.gestor, senha: SENHA }).expect(200);
      expect(r.body.token).toEqual(expect.any(String));
      expect(r.body.usuario).toMatchObject({ nome: 'Marina Kowalski', papel: 'ADMIN', perfil: expect.objectContaining({ nome: 'Administrador' }), email: base.emails.gestor });
    });

    it('recusa senha errada com CREDENCIAIS', async () => {
      const r = await http().post('/api/v1/auth/login').send({ email: base.emails.gestor, senha: 'errada' }).expect(401);
      expect(r.body).toMatchObject({ codigo: 'CREDENCIAIS', mensagem: expect.any(String) });
    });

    it('exige token e responde no formato de erro do contrato', async () => {
      const r = await http().get('/api/v1/painel').expect(401);
      expect(r.body.codigo).toBe('NAO_AUTENTICADO');
    });

    it('GET /auth/me traz a empresa', async () => {
      const r = await api(token).get('/auth/me').expect(200);
      expect(r.body.empresa).toEqual({ id: base.tenantId, nome: 'Usinagem Teste A' });
    });

    it('POST /auth/login sem e-mail válido responde 400', async () => {
      const r = await http().post('/api/v1/auth/login').send({ email: 'sem-arroba' }).expect(400);
      expect(r.body.codigo).toBe('VALIDACAO');
    });

    it('token adulterado responde SESSAO_EXPIRADA', async () => {
      const r = await api(`${token}x`).get('/auth/me').expect(401);
      expect(r.body.codigo).toBe('SESSAO_EXPIRADA');
    });
  });

  describe('perfis, senhas e auditoria', () => {
    it('perfil sem permissão recebe 403 e /auth/me traz perfil e permissões', async () => {
      const me = await api(tokenRicardo).get('/auth/me').expect(200);
      expect(me.body).toMatchObject({ papel: 'OPERADOR', perfil: { nome: 'Produção/Técnico' }, colaboradorId: base.colaboradores.ricardo });
      expect(me.body.permissoes).toContain('operador.gerenciar');
      const r = await api(tokenRicardo).post('/orcamentos', bucha()).expect(403);
      expect(r.body).toMatchObject({ codigo: 'SEM_PERMISSAO', detalhes: { permissao: 'orcamentos.gerenciar' } });
      await api(tokenCarla).get('/financeiro/titulos').expect(200);
      expect((await api(tokenCarla).post('/tabelas-custos', { competencia: '2027-06' }).expect(403)).body.detalhes.permissao).toBe('custos.gerenciar');
      await api(tokenCarla).post('/usuarios', { nome: 'X', email: `x@a-${sufixo}.test`, perfilId: 'x' }).expect(403);
      await api(token).get('/usuarios').expect(200);
      expect((await api(tokenRicardo).get('/usuarios/opcoes').expect(200)).body.length).toBeGreaterThan(3);
    });

    it('Produção/Técnico vê a OS sem custo-hora', async () => {
      const os = await api(tokenRicardo).get(`/ordens-servico/${base.ordens[41]}`).expect(200);
      expect(os.body).toMatchObject({ mascarado: true, operacoes: [expect.objectContaining({ custoHora: null, descricao: 'Torneamento CNC' })] });
      expect(os.body.resultado.horasProjetadas).toBe('4.35');
      const centros = await api(tokenRicardo).get('/centros-trabalho').expect(200);
      expect(centros.body.mascarado).toBe(true);
      expect(centros.body.itens.every((c: { custoHoraVigente: unknown }) => c.custoHoraVigente === null)).toBe(true);
      const painel = await api(tokenRicardo).get('/painel').expect(200);
      expect(painel.body.centros[0]).toMatchObject({ cheioHora: null, precoHora: null });
      expect((await api(token).get(`/ordens-servico/${base.ordens[41]}`).expect(200)).body.operacoes[0].custoHora).toBe('117.7777777778');
    });

    it('usuário novo troca a senha provisória; senha fraca é recusada; redefinir gera outra', async () => {
      const perfis = await api(tokenAdmin).get('/perfis').expect(200);
      expect(perfis.body.map((p: { nome: string }) => p.nome)).toEqual(expect.arrayContaining(['Administrador', 'Gerente', 'Orçamentista', 'Produção/Técnico', 'Compras', 'Financeiro', 'Recepção']));
      const recepcao = perfis.body.find((p: { nome: string }) => p.nome === 'Recepção');
      expect((await api(tokenAdmin).patch(`/perfis/${recepcao.id}`, { nome: 'Balcão' }).expect(422)).body.codigo).toBe('PERFIL_PADRAO');
      const catalogo = await api(tokenAdmin).get('/permissoes').expect(200);
      expect(catalogo.body.find((p: { chave: string }) => p.chave === 'custo.ver_custo_hora')).toMatchObject({ sensivel: true });

      const novo = await api(tokenAdmin).post('/usuarios', { nome: 'Joana Recepção', email: `joana@a-${sufixo}.test`, perfilId: recepcao.id }).expect(201);
      expect(novo.body.senhaProvisoria).toMatch(/^[A-Za-z0-9]{12}$/);
      const l1 = await http().post('/api/v1/auth/login').send({ email: `joana@a-${sufixo}.test`, senha: novo.body.senhaProvisoria }).expect(200);
      expect(l1.body.trocarSenha).toBe(true);
      const fraca = await api(l1.body.token).post('/auth/trocar-senha', { senhaAtual: novo.body.senhaProvisoria, novaSenha: 'curta123' }).expect(422);
      expect(fraca.body.codigo).toBe('SENHA_FRACA');
      await api(l1.body.token).post('/auth/trocar-senha', { senhaAtual: novo.body.senhaProvisoria, novaSenha: 'Oficina2026Forte' }).expect(200);
      expect((await http().post('/api/v1/auth/login').send({ email: `joana@a-${sufixo}.test`, senha: 'Oficina2026Forte' }).expect(200)).body.trocarSenha).toBe(false);
      const redef = await api(tokenAdmin).post(`/usuarios/${novo.body.id}/redefinir-senha`).expect(200);
      await http().post('/api/v1/auth/login').send({ email: `joana@a-${sufixo}.test`, senha: 'Oficina2026Forte' }).expect(401);
      expect((await http().post('/api/v1/auth/login').send({ email: `joana@a-${sufixo}.test`, senha: redef.body.senhaProvisoria }).expect(200)).body.trocarSenha).toBe(true);
      await api(tokenAdmin).patch(`/usuarios/${novo.body.id}`, { ativo: false }).expect(200);
      await http().post('/api/v1/auth/login').send({ email: `joana@a-${sufixo}.test`, senha: redef.body.senhaProvisoria }).expect(401);
    });

    it('auditoria registra a publicação da tabela e a alteração do orçamento', async () => {
      const t = await api(tokenOutra).post('/tabelas-custos', { competencia: '2026-10' }).expect(201);
      await api(tokenOutra).post(`/tabelas-custos/${t.body.id}/publicar`).expect(200);
      const trilha = await api(tokenOutra).get(`/auditoria?entidade=TabelaCustos&entidadeId=${t.body.id}`).expect(200);
      expect(trilha.body.itens.map((i: { acao: string }) => i.acao)).toEqual(['publicar', 'criar']);
      expect(trilha.body.itens[0]).toMatchObject({ antes: { status: 'RASCUNHO' }, depois: { status: 'VIGENTE' }, usuario: { nome: 'Marina Kowalski' } });

      const o = await api(token).post('/orcamentos', { ...bucha(), titulo: 'Bucha auditada' }).expect(201);
      await api(token).put(`/orcamentos/${o.body.id}`, { ...bucha(), titulo: 'Bucha auditada — revisão' }).expect(200);
      const log = await api(token).get(`/auditoria?entidade=orcamentos&entidadeId=${o.body.id}`).expect(200);
      expect(log.body.itens[0]).toMatchObject({ acao: 'alterar', antes: { titulo: 'Bucha auditada' }, depois: { titulo: 'Bucha auditada — revisão' } });
      await api(tokenRicardo).get('/auditoria').expect(403);
    });
  });

  describe('usuários, perfis e permissões', () => {
    it('detalha o usuário e lista as opções de usuários ativos', async () => {
      const r = await api(tokenAdmin).get(`/usuarios/${usuarioBase}`).expect(200);
      expect(r.body).toMatchObject({ id: usuarioBase, email: base.emails.orcamentista, perfil: { nome: 'Orçamentista' } });
      const opcoes = await api(apoio.tokenSemNada).get('/usuarios/opcoes').expect(200);
      expect(opcoes.body.map((u: { id: string }) => u.id)).toContain(usuarioBase);
      expect((await api(apoio.tokenSemNada).get('/permissoes').expect(200)).body.length).toBeGreaterThan(30);
    });

    it('cria e altera um perfil próprio', async () => {
      const p = await api(tokenAdmin).post('/perfis', { nome: 'Conferente', permissoes: ['estoque.visualizar'] }).expect(201);
      expect(p.body).toMatchObject({ nome: 'Conferente', permissoes: ['estoque.visualizar'] });
      const a = await api(tokenAdmin).patch(`/perfis/${p.body.id}`, { nome: 'Conferente de estoque' }).expect(200);
      expect(a.body.nome).toBe('Conferente de estoque');
    });

    it('não liga usuário a perfil nem a colaborador de outra empresa', async () => {
      const email = `ref@b-${sufixo}.test`;
      await api(tokenOutra).post('/usuarios', { nome: 'Ref', email, perfilId: perfilOutra, colaboradorId: base.colaboradores.ricardo }).expect(404);
      expect(await db.usuario.count({ where: { email } })).toBe(0);
      const alvo = await db.usuario.findUniqueOrThrow({ where: { email: outra.emails.orcamentista } });
      await api(tokenOutra).patch(`/usuarios/${alvo.id}`, { perfilId: perfilBase }).expect(404);
      await api(tokenOutra).patch(`/usuarios/${alvo.id}`, { colaboradorId: base.colaboradores.diego }).expect(404);
    });
  });

  describe('notificações e parâmetros', () => {
    it('lê uma notificação', async () => {
      const r = await api(token).post(`/notificacoes/${notificacaoBase}/ler`).expect(200);
      expect(r.body).toMatchObject({ id: notificacaoBase, lida: true, naoLidas: expect.any(Number) });
    });

    it('ler todas na segunda empresa não marca as da primeira', async () => {
      const antes = await db.notificacao.count({ where: { tenantId: base.tenantId, lida: false } });
      await api(tokenOutra).post('/notificacoes/ler-todas').expect(200);
      expect(await db.notificacao.count({ where: { tenantId: base.tenantId, lida: false } })).toBe(antes);
    });

    it('lê e altera os parâmetros só da própria empresa', async () => {
      expect((await api(token).get('/parametros').expect(200)).body).toMatchObject({ criterioRateio: 'horas', metodoPreco: 'divisor', validadeOrcamentoDias: 15 });
      const r = await api(token).patch('/parametros', { validadeOrcamentoDias: 20 }).expect(200);
      expect(r.body.validadeOrcamentoDias).toBe(20);
      expect((await api(tokenOutra).get('/parametros').expect(200)).body.validadeOrcamentoDias).toBe(15);
    });
  });
});
