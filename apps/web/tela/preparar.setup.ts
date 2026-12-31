import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, request, test as preparar, type APIRequestContext } from '@playwright/test';
import { ARQ_DADOS, ARQ_SESSAO, PASTA_SESSAO, type Dados } from './telas';

/** Primeiro registro de uma lista da API, venha ela solta ou dentro de um objeto. */
async function primeiroId(api: APIRequestContext, caminho: string): Promise<string> {
  const r = await api.get(caminho);
  expect(r.ok(), `${caminho} respondeu ${r.status()}`).toBeTruthy();
  const corpo: unknown = await r.json();
  const lista = Array.isArray(corpo) ? corpo : Object.values(corpo as object).find(Array.isArray);
  const id = (lista as { id?: string }[] | undefined)?.[0]?.id;
  expect(id, `${caminho} veio sem registro: a carga de dados mudou?`).toBeTruthy();
  return id!;
}

preparar('semeia a empresa de teste e guarda a sessão', async ({ baseURL }) => {
  preparar.setTimeout(240_000);
  // A senha existe só durante a execução: é gerada aqui, vai para a carga de dados e para o login.
  const senha = randomBytes(18).toString('base64url');
  const saida = execFileSync('npx', ['ts-node', 'prisma/seed-tela.ts'], { cwd: resolve(import.meta.dirname, '../../api'), env: { ...process.env, TELA_SENHA: senha }, encoding: 'utf8' });
  const semente = JSON.parse(saida.trim().split('\n').at(-1)!) as {
    emails: { gestor: string };
    tabelaId: string; centroId: string; colaboradorId: string; clienteId: string; orcamentoId: string;
    ordens: Record<string, string>; portalOrcamento: string; portalOs: string;
  };

  const anonima = await request.newContext({ baseURL });
  const login = await anonima.post('/api/v1/auth/login', { data: { email: semente.emails.gestor, senha } });
  expect(login.ok(), `login respondeu ${login.status()}`).toBeTruthy();
  const { token, usuario } = (await login.json()) as { token: string; usuario: unknown };
  const api = await request.newContext({ baseURL, extraHTTPHeaders: { Authorization: `Bearer ${token}` } });

  const dados: Dados = {
    email: semente.emails.gestor,
    senha,
    tabelaId: semente.tabelaId,
    centroId: semente.centroId,
    colaboradorId: semente.colaboradorId,
    clienteId: semente.clienteId,
    orcamentoId: semente.orcamentoId,
    osId: semente.ordens['41'] ?? Object.values(semente.ordens)[0]!,
    itemId: await primeiroId(api, '/api/v1/itens'),
    fornecedorId: await primeiroId(api, '/api/v1/fornecedores'),
    cotacaoId: await primeiroId(api, '/api/v1/compras/cotacoes'),
    pedidoId: await primeiroId(api, '/api/v1/compras/pedidos'),
    portalOrcamento: new URL(semente.portalOrcamento).pathname,
    portalOs: new URL(semente.portalOs).pathname
  };

  mkdirSync(PASTA_SESSAO, { recursive: true });
  writeFileSync(ARQ_DADOS, JSON.stringify(dados, null, 2));
  writeFileSync(
    ARQ_SESSAO,
    JSON.stringify({
      cookies: [],
      origins: [
        {
          origin: baseURL,
          localStorage: [
            { name: 'promec.token', value: token },
            { name: 'promec.usuario', value: JSON.stringify(usuario) },
            { name: 'promec.tema', value: 'claro' }
          ]
        }
      ]
    })
  );
});
