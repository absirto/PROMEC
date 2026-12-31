import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { cadastrarEmpresa } from '../src/seed/empresa';

/**
 * Empresa recém-cadastrada e vazia, para o teste de tela do primeiro acesso (apps/web/tela/vazia.*).
 * `criar` cadastra como o comando empresa:criar, depois de apagar a que sobrou de uma rodada interrompida;
 * `apagar` remove a empresa no fim. A senha do primeiro acesso vem de TELA_SENHA, que o preparo gera na hora.
 * A última linha impressa por `criar` é um JSON com o que o teste precisa para entrar.
 */
const env = resolve(__dirname, '../.env');
if (existsSync(env)) process.loadEnvFile(env);

const NOME = 'Oficina Vazia de Teste de Tela';
const ADMINISTRADOR = 'Helena Prado';
const EMAIL = 'helena@tela-vazia.test';

async function main() {
  const acao = process.argv[2];
  if (acao !== 'criar' && acao !== 'apagar') throw new Error('Informe o que fazer: criar ou apagar.');
  const db = new PrismaClient();
  try {
    // Só a empresa deste teste: o nome e o e-mail do administrador precisam bater.
    await db.empresa.deleteMany({ where: { nome: NOME, usuarios: { some: { email: EMAIL } } } });
    if (acao === 'apagar') return;
    const senha = process.env.TELA_SENHA;
    if (!senha) throw new Error('Defina TELA_SENHA com a senha do primeiro acesso da empresa vazia.');
    const r = await cadastrarEmpresa(db, { nome: NOME, administrador: { nome: ADMINISTRADOR, email: EMAIL, senha } });
    console.log(JSON.stringify({ empresa: r.nome, administrador: r.administrador.nome, email: r.administrador.email }));
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
