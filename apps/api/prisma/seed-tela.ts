import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { limparComercialDemo } from '../src/seed/crm';
import { limparManutencaoDemo } from '../src/seed/manutencao';
import { limparFinanceiroDemo } from '../src/seed/financeiro';
import { semearEmpresa } from '../src/seed/semear';

/**
 * Empresa usada pelos testes de tela (apps/web/tela). Fica separada da empresa de demonstração
 * e é refeita a cada execução. A senha vem de TELA_SENHA, que o preparo dos testes gera na hora.
 * A última linha impressa é um JSON com o que os testes precisam para montar os endereços.
 */
const env = resolve(__dirname, '../.env');
if (existsSync(env)) process.loadEnvFile(env);

const PREFIXO = 'tela';
const EMPRESA = `${PREFIXO}-empresa`;

async function main() {
  const senha = process.env.TELA_SENHA;
  if (!senha) throw new Error('Defina TELA_SENHA com a senha dos usuários da empresa de teste de tela.');
  const db = new PrismaClient();
  try {
    if (await db.empresa.findUnique({ where: { id: EMPRESA } })) {
      await limparFinanceiroDemo(db, EMPRESA, PREFIXO);
      await limparComercialDemo(db, EMPRESA, PREFIXO);
      await limparManutencaoDemo(db, EMPRESA, PREFIXO);
    }
    const r = await semearEmpresa(db, { prefixo: PREFIXO, nome: 'Oficina de Teste de Tela', dominio: 'tela.test', senha });
    console.log(
      JSON.stringify({
        emails: r.emails,
        tabelaId: r.tabelaVigenteId,
        centroId: r.centros.torno,
        colaboradorId: r.colaboradores.ricardo,
        clienteId: r.clientes.metalvale,
        orcamentoId: r.orcamentoBuchaId,
        ordens: r.ordens,
        portalOrcamento: r.crm.urlOrcamento128,
        portalOs: r.crm.urlOs41
      })
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
