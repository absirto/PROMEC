import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { cadastrarEmpresa, CadastroRecusado } from '../src/seed/empresa';

/**
 * Cadastra uma empresa real, sem dados de exemplo, com o primeiro administrador.
 * Os dados chegam por variável de ambiente: EMPRESA_NOME, EMPRESA_ADMIN_NOME, EMPRESA_ADMIN_EMAIL e EMPRESA_ADMIN_SENHA.
 * A senha não é impressa nem gravada em arquivo. Em produção, quem pergunta os dados é o deploy/criar-empresa.sh.
 */
const env = resolve(__dirname, '../.env');
if (existsSync(env)) process.loadEnvFile(env);

const VARIAVEIS = ['EMPRESA_NOME', 'EMPRESA_ADMIN_NOME', 'EMPRESA_ADMIN_EMAIL', 'EMPRESA_ADMIN_SENHA'] as const;

async function main() {
  const faltando = VARIAVEIS.filter((v) => !process.env[v]);
  if (faltando.length) {
    throw new CadastroRecusado(`Defina ${faltando.join(', ')} para cadastrar a empresa. Nada foi criado.`);
  }
  const db = new PrismaClient();
  try {
    const r = await cadastrarEmpresa(db, {
      nome: process.env.EMPRESA_NOME!,
      administrador: { nome: process.env.EMPRESA_ADMIN_NOME!, email: process.env.EMPRESA_ADMIN_EMAIL!, senha: process.env.EMPRESA_ADMIN_SENHA! }
    });
    console.log(`Empresa "${r.nome}" criada, sem nenhum dado de exemplo.`);
    console.log(`Administrador: ${r.administrador.nome}. Entre com ${r.administrador.email} e a senha que você definiu.`);
    console.log('No primeiro acesso o sistema pede uma senha nova, com 10 caracteres ou mais, número, letra maiúscula e minúscula.');
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  if (e instanceof CadastroRecusado) {
    console.error(e.message);
  } else {
    // a senha nunca vai para a saída, nem dentro da mensagem de um erro inesperado
    const senha = process.env.EMPRESA_ADMIN_SENHA;
    const motivo = e instanceof Error ? e.message : String(e);
    console.error('Não foi possível cadastrar a empresa. Nada foi criado.');
    console.error(senha ? motivo.split(senha).join('***') : motivo);
  }
  process.exit(1);
});
