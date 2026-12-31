import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { TODAS } from '../src/acesso/permissoes';
import { configurar } from '../src/configurar';
import { semearEmpresa } from '../src/seed/semear';

export const SENHA = 'senha-de-teste';
export const sufixo = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
/** Início dos ids semeados na primeira empresa: não pode aparecer em nada que a segunda lê. */
export const PREFIXO_BASE = `e2e-a-${sufixo}`;

type Empresa = Awaited<ReturnType<typeof semearEmpresa>>;

export let app: INestApplication;
export let db: PrismaClient;
export let base: Empresa;
export let outra: Empresa;
export let token: string;
export let tokenOrcamentista: string;
export let tokenOutra: string;
export let tokenAdmin: string;
export let tokenCarla: string;
export let tokenRicardo: string;
/** Perfil sem nenhuma permissão. */
export let tokenSemNada: string;
/** Perfil com todos os `*.visualizar` e nada de gerenciar. */
export let tokenLeitura: string;
/** Perfil com todos os módulos e nenhuma permissão sensível. */
export let tokenSemSensiveis: string;

export const http = () => request(app.getHttpServer());
export const api = (t: string) => ({
  get: (url: string) => http().get(`/api/v1${url}`).set('Authorization', `Bearer ${t}`),
  post: (url: string, body: object = {}) => http().post(`/api/v1${url}`).set('Authorization', `Bearer ${t}`).send(body),
  put: (url: string, body: object) => http().put(`/api/v1${url}`).set('Authorization', `Bearer ${t}`).send(body),
  patch: (url: string, body: object) => http().patch(`/api/v1${url}`).set('Authorization', `Bearer ${t}`).send(body),
  delete: (url: string) => http().delete(`/api/v1${url}`).set('Authorization', `Bearer ${t}`)
});
export const del = (t: string, url: string) => api(t).delete(url);
export const login = async (email: string) => (await http().post('/api/v1/auth/login').send({ email, senha: SENHA }).expect(200)).body.token as string;

export const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
/** Ano da série de numeração (ORC, OS, CR...): a API numera pelo ano corrente. */
export const ano = new Date().getFullYear();
/**
 * Número esperado do próximo registro de uma série. O seed de demonstração é de 2026 e termina em `ultimoDoSeed`:
 * no mesmo ano a série continua dali; nos anos seguintes ela recomeça do 1.
 */
export const proximo = (prefixo: string, ultimoDoSeed: number, passo = 1) => `${prefixo}-${ano}-${String((ano === 2026 ? ultimoDoSeed : 0) + passo).padStart(5, '0')}`;
export const dia = (n: number) => new Date(Date.parse(`${hoje}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

export const bucha = () => ({
  clienteId: base.clientes.metalvale,
  titulo: 'Bucha de latão H7 — teste',
  segmento: 'USINAGEM',
  lote: 10,
  impostos: '0.14',
  comissao: '0',
  margemAlvo: '0.20',
  margemMinima: '0.15',
  desconto: '0',
  linhas: [
    { tipo: 'material', descricao: 'Barra de latão C360 Ø25', base: 'peca', quantidade: '1', custoUnitario: '8.00' },
    { tipo: 'operacao', descricao: 'Torneamento', centroId: base.centros.torno, cicloHorasPorPeca: '0.1', setupHorasPorLote: '3' }
  ]
});

/** Cria um usuário com um perfil sob medida na primeira empresa e devolve o token dele. */
export async function tokenComPermissoes(nome: string, permissoes: string[]) {
  const perfil = await db.perfil.create({ data: { tenantId: base.tenantId, nome: `Teste ${nome}`, padrao: false, permissoes } });
  const email = `${nome}@a-${sufixo}.test`;
  await db.usuario.create({ data: { tenantId: base.tenantId, nome, email, senhaHash: await bcrypt.hash(SENHA, 10), papel: 'OPERADOR', perfilId: perfil.id } });
  return login(email);
}

/** Registra a subida da aplicação, o seed das duas empresas, os logins e a limpeza do arquivo. */
export function preparar() {
  beforeAll(async () => {
    db = new PrismaClient();
    base = await semearEmpresa(db, { prefixo: `e2e-a-${sufixo}`, nome: 'Usinagem Teste A', dominio: `a-${sufixo}.test`, senha: SENHA });
    outra = await semearEmpresa(db, { prefixo: `e2e-b-${sufixo}`, nome: 'Caldeiraria Teste B', dominio: `b-${sufixo}.test`, senha: SENHA });
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = configurar(mod.createNestApplication());
    await app.init();
    token = await login(base.emails.gestor);
    tokenOrcamentista = await login(base.emails.orcamentista);
    tokenOutra = await login(outra.emails.gestor);
    tokenCarla = await login(base.emails.financeiro);
    tokenRicardo = await login(base.emails.producao);
    const admin = await db.perfil.findFirstOrThrow({ where: { tenantId: base.tenantId, nome: 'Administrador' } });
    await db.usuario.create({
      data: { tenantId: base.tenantId, nome: 'Admin Teste', email: `admin@a-${sufixo}.test`, senhaHash: await bcrypt.hash(SENHA, 10), papel: 'ADMIN', perfilId: admin.id }
    });
    tokenAdmin = await login(`admin@a-${sufixo}.test`);
    tokenSemNada = await tokenComPermissoes('semnada', []);
    tokenLeitura = await tokenComPermissoes('leitura', TODAS.filter((p) => p.endsWith('.visualizar')));
    tokenSemSensiveis = await tokenComPermissoes('semsensiveis', TODAS.filter((p) => /\.(visualizar|gerenciar)$/.test(p)));
  }, 120_000);

  afterAll(async () => {
    const ids = [base?.tenantId, outra?.tenantId].filter(Boolean);
    await db.ordemServico.deleteMany({ where: { tenantId: { in: ids } } });
    await db.orcamento.deleteMany({ where: { tenantId: { in: ids } } });
    await db.empresa.deleteMany({ where: { id: { in: ids } } });
    await db.$disconnect();
    await app?.close();
  });
}

export interface Rota {
  /** Método e caminho como o controlador declara, por exemplo `PATCH /clientes/:id`. */
  rota: string;
  /** Ids da primeira empresa que preenchem os `:parametros`, na ordem. */
  ids?: () => string[];
  /** Corpo válido. */
  corpo?: () => object;
  /** Corpo que a validação recusa com 400. */
  invalido?: object;
  /** `livre`: basta o login. `sensivel`: exige permissão sensível. */
  acesso?: 'livre' | 'sensivel';
  /** Status quando a segunda empresa usa os ids da primeira (padrão 404 se a rota tem `:parametros`). */
  alheio?: number | null;
  /** `false` quando a consulta exige parâmetro e não serve para a varredura de listas. */
  lista?: false;
  /** Corpo da segunda empresa apontando para um registro da primeira. */
  corpoAlheio?: () => object;
}

const METODOS = { GET: 'get', POST: 'post', PUT: 'put', PATCH: 'patch', DELETE: 'delete' } as const;

function chamar(r: Rota, t: string | null, corpo?: object) {
  const [metodo, caminho] = r.rota.split(' ');
  const ids = r.ids?.() ?? [];
  let i = 0;
  const url = `/api/v1${caminho.replace(/:\w+/g, () => ids[i++] ?? 'inexistente')}`;
  const req = http()[METODOS[metodo as keyof typeof METODOS]](url);
  if (t) req.set('Authorization', `Bearer ${t}`);
  return metodo === 'GET' || metodo === 'DELETE' ? req : req.send(corpo ?? r.corpo?.() ?? {});
}

/** 401, 403, 400 e acesso por outra empresa, rota a rota. */
export function cobrirRotas(rotas: Rota[]) {
  const tabela = (lista: Rota[]) => lista.map((r) => [r.rota, r] as const);
  const protegidas = rotas.filter((r) => r.acesso !== 'livre');
  const comCorpo = rotas.filter((r) => r.invalido);
  const comId = rotas.filter((r) => r.rota.includes(':') && r.alheio !== null);
  const consultas = comId.filter((r) => r.rota.startsWith('GET '));
  const comReferencia = rotas.filter((r) => r.corpoAlheio);
  const listas = rotas.filter((r) => r.rota.startsWith('GET ') && !r.rota.includes(':') && r.lista !== false);

  describe('guardas das rotas', () => {
    it.each(tabela(rotas))('sem login: %s responde 401', async (_, r) => {
      const res = await chamar(r, null).expect(401);
      expect(res.body.codigo).toBe('NAO_AUTENTICADO');
    });

    if (protegidas.length) {
      it.each(tabela(protegidas))('sem permissão: %s responde 403', async (_, r) => {
        const t = r.acesso === 'sensivel' ? tokenSemSensiveis : r.rota.startsWith('GET ') ? tokenSemNada : tokenLeitura;
        const res = await chamar(r, t).expect(403);
        expect(res.body.codigo).toBe('SEM_PERMISSAO');
      });
    }

    if (comCorpo.length) {
      it.each(tabela(comCorpo))('dado inválido: %s responde 400', async (_, r) => {
        const res = await chamar(r, token, r.invalido).expect(400);
        expect(res.body.codigo).toBe('VALIDACAO');
      });
    }

    if (comId.length) {
      it.each(tabela(comId))('outra empresa: %s é negada', async (_, r) => {
        const res = await chamar(r, tokenOutra);
        expect(res.status).toBe(r.alheio ?? 404);
        expect(res.body.codigo).not.toBe('ROTA_NAO_ENCONTRADA');
      });
    }

    // garante que os ids existem: sem isto o 404 da outra empresa não provaria nada
    if (consultas.length) {
      it.each(tabela(consultas))('a própria empresa consulta: %s responde 200', async (_, r) => {
        await chamar(r, token).expect(200);
      });
    }

    if (comReferencia.length) {
      it.each(tabela(comReferencia))('outra empresa: %s recusa referência da primeira', async (_, r) => {
        const res = await chamar(r, tokenOutra, r.corpoAlheio!());
        expect(res.status).toBe(r.alheio ?? 404);
        expect(res.body.codigo).not.toBe('ROTA_NAO_ENCONTRADA');
      });
    }

    if (listas.length) {
      it.each(tabela(listas))('outra empresa: %s não mostra registros da primeira', async (_, r) => {
        const res = await chamar(r, tokenOutra).expect(200);
        expect(JSON.stringify(res.body)).not.toContain(PREFIXO_BASE);
      });
    }
  });
}

/** Cria a OS da bucha e leva até a entrega: é `proximo('OS', 41)` quando é a primeira conversão. */
export async function entregarOsDaBucha() {
  const orc = await api(token).post('/orcamentos', bucha()).expect(201);
  await api(token).post(`/orcamentos/${orc.body.id}/enviar`).expect(200);
  await api(token).post(`/orcamentos/${orc.body.id}/aprovar`).expect(200);
  const os = await api(token).post(`/orcamentos/${orc.body.id}/converter`, { prazo: '2030-01-15' }).expect(201);
  const id = os.body.id as string;
  const op = `/ordens-servico/${id}/operacoes/${os.body.operacoes[0].id}`;
  const marcos = await api(token).post('/colaboradores', { nome: 'Marcos Teixeira', salario: '4200', encargos: '2700' }).expect(201);
  await api(token).post('/rh/habilitacoes', { colaboradorId: marcos.body.id, centroId: base.centros.torno, descricao: 'Operação de torno CNC', emissao: '2026-01-05', validade: '2030-12-31' }).expect(201);
  await api(token).patch(`/colaboradores/${marcos.body.id}`, { alocacoes: [{ centroId: base.centros.torno, alocacao: '1' }] }).expect(200);
  await api(token).post(`${op}/iniciar`, { colaboradorId: marcos.body.id, tipo: 'PRODUCAO' }).expect(200);
  await api(token).post(`${op}/parar`, { quantidadeBoa: 10, encerrarOperacao: true }).expect(200);
  await api(token).post(`/ordens-servico/${id}/inspecao`, { itens: [{ descricao: 'Furo Ø20 H7', conforme: true }] }).expect(200);
  await api(token).post(`/ordens-servico/${id}/entregar`, { recebidoPor: 'Carlos' }).expect(200);
  return id;
}
