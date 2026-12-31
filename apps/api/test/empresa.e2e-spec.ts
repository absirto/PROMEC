import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Prisma } from '@prisma/client';
import { PERFIS_PADRAO, TODAS } from '../src/acesso/permissoes';
import { completarCnpj } from '../src/comum/documento';
import { cadastrarEmpresa, CadastroRecusado } from '../src/seed/empresa';
import { ano, api, base, db, hoje, http, outra, PREFIXO_BASE, preparar, sufixo } from './apoio';

const PASTA_API = resolve(__dirname, '..');
const RAIZ = resolve(PASTA_API, '../..');
const VARIAVEIS = ['EMPRESA_NOME', 'EMPRESA_ADMIN_NOME', 'EMPRESA_ADMIN_EMAIL', 'EMPRESA_ADMIN_SENHA'] as const;
type Dados = Partial<Record<(typeof VARIAVEIS)[number], string>>;

/** Está no nome de toda empresa que este arquivo tenta criar: é por ela que a limpeza acha as que ficaram. */
const MARCA = `Real ${sufixo}`;
const EMPRESA = `Oficina ${MARCA}`;
const EMAIL = `dono@real-${sufixo}.test`;
const senhaNova = () => `prov-${sufixo}-${Math.random().toString(36).slice(2, 10)}`;
/** Senha de primeiro acesso do administrador, gerada a cada rodada. */
const SENHA_ADMIN = senhaNova();

/** Roda `npm run empresa:criar` como o servidor roda, só com as variáveis informadas. */
function comando(dados: Dados) {
  const env = { ...process.env };
  for (const v of VARIAVEIS) delete env[v];
  const r = spawnSync('npm', ['run', '--silent', 'empresa:criar'], { cwd: PASTA_API, env: { ...env, ...dados }, encoding: 'utf8' });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, saida: `${r.stdout}\n${r.stderr}` };
}

/** Quantos registros a empresa tem em cada tabela que guarda dados de empresa (só as que têm algum). */
async function registrosDa(tenantId: string) {
  const contagem: Record<string, number> = {};
  for (const m of Prisma.dmmf.datamodel.models.filter((x) => x.fields.some((f) => f.name === 'tenantId'))) {
    const tabela = (db as unknown as Record<string, { count(a: object): Promise<number> }>)[m.name[0].toLowerCase() + m.name.slice(1)];
    const n = await tabela.count({ where: { tenantId } });
    if (n) contagem[m.name] = n;
  }
  return contagem;
}

const itensDe = (corpo: unknown) => (Array.isArray(corpo) ? corpo : (corpo as { itens: unknown[] }).itens);

const LISTAS = [
  '/clientes', '/orcamentos', '/ordens-servico', '/apontamentos/abertos', '/agendamentos', '/feriados',
  '/centros-trabalho', '/colaboradores', '/custo-fixo/competencias', '/tabelas-custos',
  '/itens', '/fornecedores', '/estoque/locais', '/estoque/saldos', '/estoque/movimentos', '/estoque/lotes',
  '/compras/requisicoes', '/compras/cotacoes', '/compras/pedidos',
  '/qualidade/planos', '/qualidade/ncs', '/qualidade/garantias',
  '/financeiro/contas', '/financeiro/centros-custo', '/financeiro/titulos', '/financeiro/recorrencias',
  '/crm/oportunidades', '/crm/atividades', '/manutencao/planos', '/manutencao/ordens',
  '/rh/ausencias', '/rh/habilitacoes', '/notificacoes', '/auditoria'
];

const TELAS = [
  '/parametros', '/planejamento', '/centros-trabalho/previa', '/custo-fixo', '/estoque/consumo-centros', '/estoque/curva-abc',
  '/financeiro/comissoes', '/financeiro/fluxo', '/financeiro/dre', '/financeiro/custo-fixo-realizado',
  '/crm/indicadores', '/manutencao/indicadores', '/manutencao/proposta',
  '/rh/habilitacoes/matriz', '/rh/disponibilidade', '/rh/produtividade',
  '/bi/gestao', '/bi/orcamentos', '/bi/producao', '/bi/comercial', '/bi/custos', '/bi/relatorio-mensal'
];

describe('cadastro de empresa real', () => {
  preparar();

  afterAll(async () => {
    await db.empresa.deleteMany({ where: { nome: { contains: MARCA } } });
  });

  describe('comando empresa:criar', () => {
    let criada: ReturnType<typeof comando>;
    let tenantId: string;
    let aoNascer: Record<string, number>;
    let entrada: { token: string; trocarSenha: boolean };
    let tokenDono: string;

    /** Nada que as duas empresas de demonstração do teste têm pode aparecer na resposta. */
    const semDemonstracao = (corpo: unknown) => {
      const texto = JSON.stringify(corpo);
      for (const marca of [PREFIXO_BASE, outra.tenantId, 'Kowalski', 'Metalúrgica Vale', 'TCNC-01']) expect(texto).not.toContain(marca);
    };

    beforeAll(async () => {
      criada = comando({ EMPRESA_NOME: `  ${EMPRESA} `, EMPRESA_ADMIN_NOME: ' Helena Prado ', EMPRESA_ADMIN_EMAIL: ` ${EMAIL.toUpperCase()} `, EMPRESA_ADMIN_SENHA: SENHA_ADMIN });
      if (criada.status !== 0) throw new Error(`O comando falhou:\n${criada.saida}`);
      tenantId = (await db.empresa.findFirstOrThrow({ where: { nome: EMPRESA } })).id;
      aoNascer = await registrosDa(tenantId);
      entrada = (await http().post('/api/v1/auth/login').send({ email: EMAIL, senha: SENHA_ADMIN }).expect(200)).body;
      tokenDono = entrada.token;
    }, 60_000);

    it('avisa que criou, diz com que e-mail entrar e não mostra a senha', () => {
      expect(criada.stdout).toContain(`Empresa "${EMPRESA}" criada, sem nenhum dado de exemplo.`);
      expect(criada.stdout).toContain(`Entre com ${EMAIL}`);
      expect(criada.saida).not.toContain(SENHA_ADMIN);
    });

    it('cria só a base: os perfis padrão, os parâmetros e o administrador', async () => {
      expect(aoNascer).toEqual({ Usuario: 1, Parametros: 1, Perfil: PERFIS_PADRAO.length });
      // a mesma contagem numa empresa de demonstração acha dados em dezenas de tabelas
      expect(Object.keys(await registrosDa(base.tenantId)).length).toBeGreaterThan(30);

      const dono = await db.usuario.findUniqueOrThrow({ where: { email: EMAIL }, include: { perfil: true } });
      expect(dono).toMatchObject({ tenantId, nome: 'Helena Prado', papel: 'ADMIN', ativo: true, trocarSenha: true, perfil: { nome: 'Administrador', padrao: true } });
      expect(dono.senhaHash).not.toContain(SENHA_ADMIN);
    });

    it('o administrador entra com a senha definida, que vale só para o primeiro acesso', async () => {
      expect(entrada.trocarSenha).toBe(true);
      const me = await api(tokenDono).get('/auth/me').expect(200);
      expect(me.body).toMatchObject({ nome: 'Helena Prado', email: EMAIL, papel: 'ADMIN', perfil: { nome: 'Administrador' }, empresa: { id: tenantId, nome: EMPRESA } });
      expect([...me.body.permissoes].sort()).toEqual([...TODAS].sort());
    });

    it('abre o painel zerado, com o aviso de que falta a Tabela de Custos', async () => {
      const painel = await api(tokenDono).get('/painel').expect(200);
      expect(painel.body).toMatchObject({ usuario: 'Helena', tabelaVigente: null, centros: [], ocupacao: [] });
      expect(painel.body.alertas).toEqual([expect.objectContaining({ tipo: 'perigo', link: '/tabelas-custos' })]);
      semDemonstracao(painel.body);
      expect((await api(tokenDono).get('/tabelas-custos/vigente').expect(404)).body.codigo).toBe('SEM_VIGENTE');
      // é por esta lista que as telas perguntam: sem tabela publicada ela vem vazia, sem erro
      expect((await api(tokenDono).get('/tabelas-custos?status=VIGENTE').expect(200)).body).toEqual([]);
    });

    it.each(LISTAS)('lista vazia: GET %s', async (rota) => {
      const r = await api(tokenDono).get(rota).expect(200);
      expect(itensDe(r.body)).toEqual([]);
    });

    it.each(TELAS)('abre sem erro e sem dado de demonstração: GET %s', async (rota) => {
      const r = await api(tokenDono).get(rota).expect(200);
      semDemonstracao(r.body);
    });

    it('usuários e perfis mostram só o administrador e os perfis padrão', async () => {
      const usuarios = await api(tokenDono).get('/usuarios').expect(200);
      expect(usuarios.body.itens.map((u: { email: string }) => u.email)).toEqual([EMAIL]);
      const perfis = await api(tokenDono).get('/perfis').expect(200);
      expect(perfis.body.map((p: { nome: string }) => p.nome).sort()).toEqual(PERFIS_PADRAO.map((p) => p.nome).sort());
    });

    it('chega ao primeiro orçamento só com o que cadastrou, e a numeração começa do 1', async () => {
      const cliente = await api(tokenDono).post('/clientes', { tipo: 'PJ', nome: 'Primeiro Cliente Ltda.', documento: completarCnpj('441234560001') }).expect(201);
      const centro = await api(tokenDono).post('/centros-trabalho', { codigo: 'TORNO-1', nome: 'Torno', tipo: 'maquina', horasExpediente: '220', eficiencia: '0.75' }).expect(201);
      const orcamento = {
        clienteId: cliente.body.id,
        titulo: 'Primeiro orçamento',
        segmento: 'USINAGEM',
        lote: 10,
        impostos: '0.10',
        comissao: '0',
        margemAlvo: '0.20',
        margemMinima: '0.15',
        desconto: '0',
        linhas: [{ tipo: 'operacao', descricao: 'Torneamento', centroId: centro.body.id, cicloHorasPorPeca: '0.1', setupHorasPorLote: '1' }]
      };
      const cedo = await api(tokenDono).post('/orcamentos', orcamento);
      expect(cedo.body.codigo).toBe('SEM_VIGENTE');

      const competencia = hoje.slice(0, 7);
      await api(tokenDono).post('/custo-fixo', { competencia, categoria: 'aluguel', descricao: 'Aluguel', valor: '3000' }).expect(201);
      const tabela = await api(tokenDono).post('/tabelas-custos', { competencia }).expect(201);
      await api(tokenDono).post(`/tabelas-custos/${tabela.body.id}/publicar`).expect(200);

      const criado = await api(tokenDono).post('/orcamentos', orcamento).expect(201);
      expect(criado.body).toMatchObject({ numero: `ORC-${ano}-00001`, status: 'RASCUNHO' });
      expect((await api(tokenDono).get('/painel').expect(200)).body.tabelaVigente).toMatchObject({ competencia, versao: 1 });
    });

    it('criar de novo com o mesmo e-mail é recusado e não cria nada', async () => {
      const outraSenha = senhaNova();
      const segunda = `Segunda ${MARCA}`;
      const r = comando({ EMPRESA_NOME: segunda, EMPRESA_ADMIN_NOME: 'Outra Pessoa', EMPRESA_ADMIN_EMAIL: EMAIL.toUpperCase(), EMPRESA_ADMIN_SENHA: outraSenha });
      expect(r.status).toBe(1);
      expect(r.stderr).toContain(`O e-mail ${EMAIL} já é usado por um acesso do ProMEC. Nada foi criado.`);
      expect(r.saida).not.toContain(outraSenha);
      expect(await db.empresa.count({ where: { nome: segunda } })).toBe(0);
      expect(await db.usuario.count({ where: { email: EMAIL } })).toBe(1);
      // o acesso que já existia continua com a senha dele
      await http().post('/api/v1/auth/login').send({ email: EMAIL, senha: outraSenha }).expect(401);
      await http().post('/api/v1/auth/login').send({ email: EMAIL, senha: SENHA_ADMIN }).expect(200);
    });

    it('recusa também o e-mail de um acesso de outra empresa', async () => {
      const terceira = `Terceira ${MARCA}`;
      const tentativa = cadastrarEmpresa(db, { nome: terceira, administrador: { nome: 'Intruso', email: base.emails.gestor, senha: senhaNova() } });
      await expect(tentativa).rejects.toBeInstanceOf(CadastroRecusado);
      expect(await db.empresa.count({ where: { nome: terceira } })).toBe(0);
      expect((await db.usuario.findUniqueOrThrow({ where: { email: base.emails.gestor } })).tenantId).toBe(base.tenantId);
    });

    const recusas: [string, Dados, string][] = [
      ['e-mail inválido', { EMPRESA_ADMIN_EMAIL: 'sem-arroba' }, 'Informe um e-mail válido para o administrador'],
      ['senha com menos de 8 caracteres', { EMPRESA_ADMIN_SENHA: 'Curta12' }, 'A senha precisa ter 8 caracteres ou mais.'],
      ['nome da empresa em branco', { EMPRESA_NOME: '   ' }, 'Informe o nome da empresa.'],
      ['senha não informada', { EMPRESA_ADMIN_SENHA: '' }, 'Defina EMPRESA_ADMIN_SENHA para cadastrar a empresa.']
    ];
    it.each(recusas)('recusa %s sem criar nada', async (_, trocado, mensagem) => {
      const dados = { EMPRESA_NOME: `Recusada ${MARCA}`, EMPRESA_ADMIN_NOME: 'Fulano', EMPRESA_ADMIN_EMAIL: `recusado@real-${sufixo}.test`, EMPRESA_ADMIN_SENHA: senhaNova(), ...trocado };
      const r = comando(dados);
      expect(r.status).toBe(1);
      expect(r.stdout).toBe('');
      expect(r.stderr).toContain(mensagem);
      if (dados.EMPRESA_ADMIN_SENHA) expect(r.saida).not.toContain(dados.EMPRESA_ADMIN_SENHA);
      expect(await db.empresa.count({ where: { nome: { contains: `Recusada ${MARCA}` } } })).toBe(0);
      expect(await db.usuario.count({ where: { email: `recusado@real-${sufixo}.test` } })).toBe(0);
    });
  });

  describe('deploy/criar-empresa.sh', () => {
    it('sem terminal, para antes de perguntar e não chama o Docker', () => {
      const pasta = mkdtempSync(join(tmpdir(), 'promec-empresa-'));
      try {
        // um `docker` de mentira no PATH: se o roteiro chegasse a chamá-lo, ele deixaria a marca
        const marca = join(pasta, 'docker-foi-chamado');
        writeFileSync(join(pasta, 'docker'), `#!/bin/sh\ntouch "${marca}"\n`);
        chmodSync(join(pasta, 'docker'), 0o755);
        const senha = senhaNova();
        const r = spawnSync('sh', [resolve(RAIZ, 'deploy/criar-empresa.sh')], {
          env: { ...process.env, PATH: `${pasta}:${process.env.PATH}` },
          input: `Sem Terminal ${MARCA}\nFulano\nfulano@real-${sufixo}.test\n${senha}\n${senha}\ns\n`,
          encoding: 'utf8'
        });
        expect(r.status).toBe(1);
        expect(r.stderr).toContain('precisa de um terminal. Nada foi criado.');
        expect(`${r.stdout}\n${r.stderr}`).not.toContain(senha);
        expect(existsSync(marca)).toBe(false);
      } finally {
        rmSync(pasta, { recursive: true, force: true });
      }
    });
  });
});
