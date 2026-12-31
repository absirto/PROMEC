import { limparLimitePortal } from '../src/portal/limite.guard';
import { api, base, bucha, cobrirRotas, db, entregarOsDaBucha, http, outra, preparar, sufixo, token, tokenOrcamentista, tokenOutra, ano, proximo } from './apoio';

describe('CRM e portal do cliente', () => {
  preparar();

  let oportunidade: string;
  let atividade: string;
  beforeAll(async () => {
    limparLimitePortal();
    await entregarOsDaBucha();
    oportunidade = `e2e-a-${sufixo}-op-lead`;
    atividade = (await db.atividade.findFirstOrThrow({ where: { tenantId: base.tenantId, concluida: false } })).id;
  });

  const marina = async () => (await db.usuario.findUniqueOrThrow({ where: { email: base.emails.gestor } })).id;
  let responsavel: string;
  beforeAll(async () => {
    responsavel = await marina();
  });
  const atividadeNova = () => ({ tipo: 'LIGACAO', assunto: 'Ligar', data: '2030-01-10T12:00:00Z', responsavelId: responsavel });

  cobrirRotas([
    { rota: 'GET /crm/oportunidades' },
    { rota: 'POST /crm/oportunidades', corpo: () => ({ titulo: 'Guarda' }), invalido: { titulo: '' }, corpoAlheio: () => ({ titulo: 'Intrusa', clienteId: base.clientes.metalvale }) },
    { rota: 'GET /crm/oportunidades/:id', ids: () => [oportunidade] },
    { rota: 'PATCH /crm/oportunidades/:id', ids: () => [oportunidade], corpo: () => ({ contato: 'x' }), invalido: { origem: 'SONHO' } },
    { rota: 'POST /crm/oportunidades/:id/mover', ids: () => [oportunidade], corpo: () => ({ etapa: 'CONTATO' }), invalido: { etapa: 'LUA' } },
    { rota: 'POST /crm/oportunidades/:id/perder', ids: () => [oportunidade], corpo: () => ({ motivo: 'PRAZO' }), invalido: { motivo: 'AZAR' } },
    { rota: 'GET /crm/atividades' },
    { rota: 'POST /crm/atividades', corpo: atividadeNova, invalido: { tipo: 'SINAL' }, corpoAlheio: atividadeNova },
    { rota: 'PATCH /crm/atividades/:id', ids: () => [atividade], corpo: () => ({ assunto: 'x' }), invalido: { data: 'logo' } },
    { rota: 'POST /crm/atividades/:id/concluir', ids: () => [atividade], corpo: () => ({ resultado: 'x' }), invalido: { resultado: '' } },
    { rota: 'GET /crm/indicadores' },
    { rota: 'GET /clientes/:id/ficha', ids: () => [base.clientes.metalvale] }
  ]);

  const pub = () => ({
    get: (url: string) => http().get(`/api/v1/portal${url}`),
    post: (url: string, body: object = {}) => http().post(`/api/v1/portal${url}`).set('User-Agent', 'e2e-navegador/1.0').send(body)
  });
  const tokenDoLink = (url: string) => url.split('/').pop()!;
  const enviado = async (titulo: string) => {
    const o = await api(token).post('/orcamentos', { ...bucha(), titulo }).expect(201);
    await api(token).post(`/orcamentos/${o.body.id}/enviar`).expect(200);
    return o.body;
  };

  describe('rotas públicas do portal', () => {
    beforeEach(() => limparLimitePortal());

    const rotas: [string, 'get' | 'post', string, object?][] = [
      ['GET /portal/orcamento/:token', 'get', '/orcamento/nao-existe.abc', {}],
      ['POST /portal/orcamento/:token/aprovar', 'post', '/orcamento/nao-existe.abc/aprovar', { nome: 'x', aceite: true }],
      ['POST /portal/orcamento/:token/ajuste', 'post', '/orcamento/nao-existe.abc/ajuste', { nome: 'x', mensagem: 'x' }],
      ['GET /portal/os/:token', 'get', '/os/nao-existe.abc', {}],
      ['POST /portal/os/:token/avaliacao', 'post', '/os/nao-existe.abc/avaliacao', { nota: 5 }]
    ];
    it.each(rotas)('link inválido: %s responde 401', async (_, metodo, url, corpo) => {
      const r = await pub()[metodo](url, corpo).expect(401);
      expect(r.body.codigo).toBe('LINK_INVALIDO');
    });

    it.each([
      ['aprovar', { nome: '', aceite: 'sim' }],
      ['ajuste', { nome: 'x' }]
    ])('dado inválido no orçamento: %s responde 400', async (acao, corpo) => {
      await pub().post(`/orcamento/${base.crm.tokenOrcamento128}/${acao}`, corpo).expect(400);
    });

    it('dado inválido na avaliação responde 400', async () => {
      await pub().post(`/os/${base.crm.tokenOs41}/avaliacao`, { nota: 11 }).expect(400);
    });

    it('o link de um tipo não abre o outro e cada empresa vê só o seu', async () => {
      await pub().get(`/os/${base.crm.tokenOrcamento128}`).expect(401);
      await pub().get(`/orcamento/${base.crm.tokenOs41}`).expect(401);
      const minha = await pub().get(`/orcamento/${outra.crm.tokenOrcamento128}`).expect(200);
      expect(minha.body.empresa.nome).toBe('Caldeiraria Teste B');
    });
  });

  describe('CRM e portal', () => {
    beforeAll(() => limparLimitePortal());

    it('o ciclo do orçamento move a oportunidade no funil; perda por preço exige o preço aceito', async () => {
      const a = await enviado('Funil — perdido por preço');
      const op = async (titulo: string) => (await api(token).get(`/crm/oportunidades?q=${encodeURIComponent(titulo)}`).expect(200)).body.itens[0];
      expect(await op('Funil — perdido por preço')).toMatchObject({ etapa: 'ORCAMENTO_ENVIADO', orcamentoId: a.id, valorEstimado: '835.02', responsavel: { nome: 'Marina Kowalski' } });
      await api(token).post(`/orcamentos/${a.id}/negociar`).expect(200);
      expect((await op('Funil — perdido por preço')).etapa).toBe('NEGOCIACAO');
      expect((await api(token).post(`/orcamentos/${a.id}/recusar`, { motivo: 'PRECO' }).expect(422)).body.codigo).toBe('PRECO_ACEITO_OBRIGATORIO');
      await api(token).post(`/orcamentos/${a.id}/recusar`, { motivo: 'PRECO', precoAceito: '700', concorrente: 'Usinagem Pomerode' }).expect(200);
      expect(await op('Funil — perdido por preço')).toMatchObject({ etapa: 'PERDIDO', motivoPerda: 'PRECO', precoAceito: '700.00' });

      const g = await enviado('Funil — ganho');
      await api(token).post(`/orcamentos/${g.id}/aprovar`).expect(200);
      expect((await op('Funil — ganho')).etapa).toBe('GANHO');
      const lista = await api(token).get('/crm/oportunidades').expect(200);
      expect(lista.body.funil.PERDIDO.quantidade).toBeGreaterThanOrEqual(3);
      const manual = await api(token).post('/crm/oportunidades', { titulo: 'Lead de teste', contato: 'Fulano', origem: 'SITE', valorEstimado: '1000' }).expect(201);
      expect((await api(token).post(`/crm/oportunidades/${manual.body.id}/perder`, { motivo: 'PRECO' }).expect(422)).body.codigo).toBe('PRECO_ACEITO_OBRIGATORIO');
      await api(token).post(`/crm/oportunidades/${manual.body.id}/mover`, { etapa: 'CONTATO' }).expect(200);
      const ind = await api(token).get('/crm/indicadores?meses=6').expect(200);
      expect(ind.body.motivosPerda.find((m: { motivo: string }) => m.motivo === 'PRECO').quantidade).toBeGreaterThanOrEqual(2);
      expect(ind.body.precoAceitoSobreOfertado).not.toBeNull();
    });

    it('rotina cria follow-up de orçamento sem resposta, sem duplicar; concluir cria o próximo passo', async () => {
      const o = await enviado('Follow-up de teste');
      await db.orcamento.update({ where: { id: o.id }, data: { enviadoEm: new Date(Date.now() - 4 * 86_400_000) } });
      const r1 = await api(token).post('/financeiro/rotina').expect(200);
      expect(r1.body.followUps).toBeGreaterThanOrEqual(1);
      await api(token).post('/financeiro/rotina').expect(200);
      const pend = (await api(token).get('/crm/atividades?pendentes=true').expect(200)).body.itens.filter((a: { orcamento: { id: string } | null }) => a.orcamento?.id === o.id);
      expect(pend).toHaveLength(1);
      expect(pend[0]).toMatchObject({ tipo: 'LIGACAO', automatica: true });
      const c = await api(token)
        .post(`/crm/atividades/${pend[0].id}/concluir`, { resultado: 'Cliente pediu mais 2 dias', proximoPasso: { tipo: 'LIGACAO', data: new Date(Date.now() + 2 * 86_400_000).toISOString(), assunto: 'Ligar de novo' } })
        .expect(200);
      expect(c.body).toMatchObject({ concluida: true, proximaAtividade: { assunto: 'Ligar de novo', orcamento: { id: o.id } } });
    });

    it('portal: link inválido, nada de custo ou margem, ajuste, aprovação com OS e notificação', async () => {
      expect((await pub().get('/orcamento/nao-existe.abc').expect(401)).body.codigo).toBe('LINK_INVALIDO');
      const tokenOrc = base.crm.tokenOrcamento128;
      const v = await pub().get(`/orcamento/${tokenOrc}`).expect(200);
      expect(v.body).toMatchObject({ numero: 'ORC-2026-00128', precoFinalLote: '793.27', lote: 10, status: 'ENVIADO', objeto: { desenho: 'BUC-H7-020' }, vendedor: { nome: 'Paulo Henrique Souza' } });
      const json = JSON.stringify(v.body);
      for (const proibido of ['custoHora', 'cheioHora', 'margem', 'custoLote', 'explicacao', '117.78', 'imposto', 'custo']) expect(json).not.toContain(proibido);
      expect(v.body.composicao.reduce((a: number, g: { valor: string }) => a + Number(g.valor), 0).toFixed(2)).toBe('793.27');
      expect(v.body.curvaLote.map((p: { quantidade: number }) => p.quantidade)).toEqual([10, 50, 100]);

      const aj = await pub().post(`/orcamento/${tokenOrc}/ajuste`, { nome: 'Carlos Weber', mensagem: 'Conseguem entregar em 10 dias?' }).expect(200);
      expect(aj.body.status).toBe('EM_NEGOCIACAO');
      expect((await api(token).get(`/orcamentos/${base.orcamentoBuchaId}`).expect(200)).body.status).toBe('EM_NEGOCIACAO');
      const tarefas = (await api(tokenOrcamentista).get('/crm/atividades?pendentes=true').expect(200)).body.itens;
      expect(tarefas.some((a: { assunto: string }) => a.assunto.includes('Ajuste pedido no portal para o ORC-2026-00128'))).toBe(true);

      const extra = await api(token).post('/crm/oportunidades', { titulo: 'Bucha H7 — segunda oportunidade ligada', clienteId: base.clientes.metalvale, orcamentoId: base.orcamentoBuchaId }).expect(201);
      const ap = await pub().post(`/orcamento/${tokenOrc}/aprovar`, { nome: 'Carlos Weber', aceite: true }).expect(200);
      expect((await api(token).get(`/crm/oportunidades/${extra.body.id}`).expect(200)).body.etapa).toBe('GANHO');
      const depois = await pub().get(`/orcamento/${tokenOrc}`).expect(200);
      expect(depois.body.os).toMatchObject({ numero: ap.body.os.numero, prazo: expect.stringMatching(/^\d{4}-/), linkAcompanhamento: expect.stringContaining('/portal/os/') });
      expect(ap.body.os.linkAcompanhamento).toBe(depois.body.os.linkAcompanhamento);
      const acompanhar = await pub().get(`/os/${depois.body.os.linkAcompanhamento.split('/').pop()}`).expect(200);
      expect(acompanhar.body).toMatchObject({ numero: ap.body.os.numero, status: 'EM_FILA' });
      expect(ap.body).toMatchObject({ os: { numero: expect.stringMatching(new RegExp(`^OS-${ano}-`)) }, aceite: { nome: 'Carlos Weber', userAgent: 'e2e-navegador/1.0', ip: expect.any(String) } });
      expect((await api(token).get(`/orcamentos/${base.orcamentoBuchaId}`).expect(200)).body.status).toBe('CONVERTIDO');
      const dup = await pub().post(`/orcamento/${tokenOrc}/aprovar`, { nome: 'Carlos Weber', aceite: true }).expect(409);
      expect(dup.body).toMatchObject({ codigo: 'JA_APROVADO', detalhes: { aceite: { nome: 'Carlos Weber' } } });
      const notas = await api(token).get('/notificacoes?naoLidas=true').expect(200);
      expect(notas.body.itens.some((n: { titulo: string; tipo: string }) => n.titulo === 'ORC-2026-00128 aprovado pelo cliente' && n.tipo === 'SUCESSO')).toBe(true);
      expect((await api(token).post('/notificacoes/ler-todas').expect(200)).body.naoLidas).toBe(0);
      expect((await api(token).get('/crm/oportunidades?q=Bucha de latão H7 — lote piloto').expect(200)).body.itens[0].etapa).toBe('GANHO');
      const trilha = await api(token).get(`/auditoria?entidade=Orcamento&entidadeId=${base.orcamentoBuchaId}`).expect(200);
      expect(trilha.body.itens[0]).toMatchObject({ acao: 'aprovado_no_portal', usuario: { nome: 'Portal do cliente / sistema' } });
    });

    it('portal: orçamento vencido não é aprovado e o link interno traz WhatsApp e e-mail', async () => {
      const o = await enviado('Orçamento que vai vencer');
      const link = await api(token).post(`/orcamentos/${o.id}/link-portal`).expect(200);
      expect(link.body).toMatchObject({ url: expect.stringContaining('/portal/orcamento/'), whatsapp: expect.stringMatching(/^https:\/\/wa\.me\/55\d+\?text=/), email: { assunto: expect.stringContaining(o.numero) } });
      await db.orcamento.update({ where: { id: o.id }, data: { validade: new Date(Date.now() - 2 * 86_400_000) } });
      const r = await pub().post(`/orcamento/${tokenDoLink(link.body.url)}/aprovar`, { nome: 'Fulano', aceite: true }).expect(409);
      expect(r.body.codigo).toBe('ORCAMENTO_VENCIDO');
      const novo = await api(token).post(`/orcamentos/${o.id}/link-portal`).expect(200);
      await pub().get(`/orcamento/${tokenDoLink(link.body.url)}`).expect(401);
      await pub().get(`/orcamento/${tokenDoLink(novo.body.url)}`).expect(200);
      const ficha = await api(token).get(`/clientes/${base.clientes.metalvale}/ficha`).expect(200);
      expect(ficha.body.mensagens.some((m: { canal: string }) => m.canal === 'LINK_PORTAL')).toBe(true);
      expect(ficha.body.resumo).toMatchObject({ orcamentos: expect.any(Number), taxaConversao: expect.any(String) });
    });

    it('portal: acompanhar a OS e avaliar uma vez depois da entrega', async () => {
      const os41 = await pub().get(`/os/${base.crm.tokenOs41}`).expect(200);
      expect(os41.body).toMatchObject({ numero: 'OS-2026-00041', status: 'EM_EXECUCAO', pecas: { prontas: 4, lote: 10 }, responsavel: { nome: 'Ricardo' } });
      expect(os41.body.etapas.map((e: { etapa: string }) => e.etapa)).toEqual(['APROVADO', 'MATERIAL_SEPARADO', 'NA_MAQUINA', 'INSPECAO', 'PRONTO']);
      for (const proibido of ['custoHora', 'margem', 'custoLote', 'explicacao', '117.78', 'custo']) expect(JSON.stringify(os41.body)).not.toContain(proibido);
      expect((await pub().post(`/os/${base.crm.tokenOs41}/avaliacao`, { nota: 10 }).expect(409)).body.codigo).toBe('OS_NAO_ENTREGUE');
      const [entregue] = (await api(token).get(`/ordens-servico?q=${proximo('OS', 41)}`).expect(200)).body.itens;
      const link = await api(token).post(`/ordens-servico/${entregue.id}/link-portal`).expect(200);
      const tk = tokenDoLink(link.body.url);
      const vista = await pub().get(`/os/${tk}`).expect(200);
      expect(vista.body).toMatchObject({ status: 'ENTREGUE', laudo: { disponivel: true }, podeAvaliar: true });
      await pub().post(`/os/${tk}/avaliacao`, { nota: 10, comentario: 'Perfeito' }).expect(201);
      expect((await pub().post(`/os/${tk}/avaliacao`, { nota: 3 }).expect(409)).body.codigo).toBe('JA_AVALIADA');
      expect((await api(token).get('/crm/indicadores').expect(200)).body.nps).not.toBeNull();
    });

    it('isola CRM, notificações e links entre empresas', async () => {
      const ops = await api(tokenOutra).get('/crm/oportunidades').expect(200);
      expect(ops.body.itens.some((o: { id: string }) => o.id.startsWith('e2e-a-'))).toBe(false);
      await api(tokenOutra).get(`/clientes/${base.clientes.metalvale}/ficha`).expect(404);
      await api(tokenOutra).post(`/orcamentos/${base.orcamentoProvisorioId}/link-portal`).expect(404);
      await api(tokenOutra).get(`/auditoria?entidadeId=${base.orcamentoBuchaId}`).expect(200).expect((r) => expect(r.body.total).toBe(0));
      await api(tokenOutra).post(`/crm/oportunidades/${'e2e-a-' + sufixo + '-op-lead'}/mover`, { etapa: 'CONTATO' }).expect(404);
    });

    it('portal limita 30 requisições por minuto por IP', async () => {
      limparLimitePortal();
      for (let i = 0; i < 30; i++) await pub().get('/orcamento/x.y').expect(401);
      expect((await pub().get('/orcamento/x.y').expect(429)).body.codigo).toBe('MUITAS_TENTATIVAS');
      limparLimitePortal();
    });
  });

  describe('oportunidades e atividades', () => {
    it('cria, edita, detalha e perde uma oportunidade; cria e edita uma atividade', async () => {
      const o = await api(token).post('/crm/oportunidades', { titulo: 'Eixo especial', clienteId: base.clientes.metalvale }).expect(201);
      await api(token).patch(`/crm/oportunidades/${o.body.id}`, { contato: 'Beltrano' }).expect(200);
      expect((await api(token).get(`/crm/oportunidades/${o.body.id}`).expect(200)).body).toMatchObject({ titulo: 'Eixo especial', contato: 'Beltrano' });
      expect((await api(token).post(`/crm/oportunidades/${o.body.id}/perder`, { motivo: 'PRAZO' }).expect(200)).body.etapa).toBe('PERDIDO');
      const a = await api(token).post('/crm/atividades', atividadeNova()).expect(201);
      expect((await api(token).patch(`/crm/atividades/${a.body.id}`, { assunto: 'Visitar' }).expect(200)).body.assunto).toBe('Visitar');
    });

    it('não liga oportunidade ou atividade a registro de outra empresa', async () => {
      const antes = await db.oportunidade.count({ where: { tenantId: outra.tenantId } });
      await api(tokenOutra).post('/crm/oportunidades', { titulo: 'x', orcamentoId: base.orcamentoBuchaId }).expect(404);
      await api(tokenOutra).post('/crm/oportunidades', { titulo: 'x', responsavelId: responsavel }).expect(404);
      const meu = await db.usuario.findUniqueOrThrow({ where: { email: outra.emails.gestor } });
      for (const ref of [{ clienteId: base.clientes.metalvale }, { oportunidadeId: oportunidade }, { orcamentoId: base.orcamentoBuchaId }]) {
        await api(tokenOutra).post('/crm/atividades', { ...atividadeNova(), responsavelId: meu.id, ...ref }).expect(404);
      }
      expect(await db.oportunidade.count({ where: { tenantId: outra.tenantId } })).toBe(antes);
    });
  });
});
