import { Prisma, PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { isEmail } from 'class-validator';
import { garantirPerfis } from '../acesso/permissoes';
import { Db } from '../tabelas-custos/entrada';

export interface BaseDaEmpresa {
  /** Id fixo, para refazer sempre a mesma empresa (demonstração e testes). Sem ele o banco gera um. */
  id?: string;
  nome: string;
  telefone?: string;
  /** Parâmetros diferentes do padrão do sistema. */
  parametros?: Omit<Prisma.ParametrosUncheckedCreateInput, 'tenantId'>;
}

/**
 * A base que toda empresa precisa para alguém entrar e as telas abrirem: a empresa, os perfis padrão e os parâmetros.
 * Centros de trabalho, custo fixo, Tabela de Custos, contas e locais de estoque ficam de fora: cada tela cadastra os seus.
 */
export async function criarEmpresaVazia(db: Db, o: BaseDaEmpresa) {
  const dados = { nome: o.nome, telefone: o.telefone ?? null };
  const empresa = o.id ? await db.empresa.upsert({ where: { id: o.id }, create: { id: o.id, ...dados }, update: dados }) : await db.empresa.create({ data: dados });
  const tenantId = empresa.id;
  const perfis = await garantirPerfis(db, tenantId, true);
  const parametros = o.parametros ?? {};
  await db.parametros.upsert({ where: { tenantId }, create: { tenantId, ...parametros }, update: parametros });
  return { tenantId, perfis };
}

export interface NovaEmpresa {
  nome: string;
  administrador: { nome: string; email: string; senha: string };
}

export const SENHA_MINIMA = 8;

/** Dado recusado: a mensagem vai inteira para quem está cadastrando. */
export class CadastroRecusado extends Error {}

const emailEmUso = (email: string) =>
  new CadastroRecusado(`O e-mail ${email} já é usado por um acesso do ProMEC. Nada foi criado. Informe outro e-mail para o administrador.`);

/** Confere os dados e devolve nomes sem espaços sobrando e o e-mail como o login compara (minúsculo). */
export function conferirNovaEmpresa(dados: NovaEmpresa): NovaEmpresa {
  const nome = (dados.nome ?? '').trim();
  const adm = dados.administrador;
  const nomeAdm = (adm?.nome ?? '').trim();
  const email = (adm?.email ?? '').trim().toLowerCase();
  const senha = adm?.senha ?? '';
  if (!nome) throw new CadastroRecusado('Informe o nome da empresa.');
  if (!nomeAdm) throw new CadastroRecusado('Informe o nome do administrador.');
  if (!isEmail(email)) throw new CadastroRecusado('Informe um e-mail válido para o administrador, como nome@empresa.com.br. Ele será o login.');
  if (senha.length < SENHA_MINIMA) throw new CadastroRecusado(`A senha precisa ter ${SENHA_MINIMA} caracteres ou mais.`);
  return { nome, administrador: { nome: nomeAdm, email, senha } };
}

/**
 * Cadastra uma empresa real, sem nenhum dado de exemplo, com o primeiro administrador.
 * A senha informada vale para o primeiro acesso: o sistema pede ao administrador uma senha nova ao entrar.
 * Recusa e-mail que já tem acesso, e nesse caso não cria nada.
 */
export async function cadastrarEmpresa(db: PrismaClient, dados: NovaEmpresa) {
  const { nome, administrador } = conferirNovaEmpresa(dados);
  const { email } = administrador;
  if (await db.usuario.findUnique({ where: { email } })) throw emailEmUso(email);
  const senhaHash = await bcrypt.hash(administrador.senha, 10);
  try {
    return await db.$transaction(async (tx) => {
      const { tenantId, perfis } = await criarEmpresaVazia(tx, { nome });
      const perfil = perfis.find((p) => p.nome === 'Administrador')!;
      const usuario = await tx.usuario.create({
        data: { tenantId, nome: administrador.nome, email, senhaHash, papel: 'ADMIN', perfilId: perfil.id, trocarSenha: true }
      });
      return { tenantId, nome, administrador: { id: usuario.id, nome: usuario.nome, email } };
    });
  } catch (e) {
    // dois cadastros ao mesmo tempo com o mesmo e-mail: o banco barra o segundo
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw emailEmUso(email);
    throw e;
  }
}
