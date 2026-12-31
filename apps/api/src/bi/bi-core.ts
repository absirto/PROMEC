import { Prisma, TabelaCustos } from '@prisma/client';
import { alertasGestao, conversaoPorFaixa, dec, indicadoresCentro, margemReal, soma, txt, type Dec, type ResultadoTabela } from '@promec/motor';
import { pd, tt } from '../comum/decimal';
import { ROTULO_MOTIVO } from '../crm/crm-core';
import { custoManutencaoPorMes } from '../manutencao/manutencao-core';
import { notificar } from '../notificacoes/notificacoes-core';
import { custoRealDa, incluirOs, OsCompleta } from '../ordens/custo';
import { hojeLocal, inicioDoDia, local, somarDias, textoData } from '../planejamento/calendario';
import { custoDoColaborador } from '../rh/rh-core';
import { horasReaisDoCentro, ultimasCompetencias } from '../rh/rh.service';
import { Db, json, resultadoDe } from '../tabelas-custos/entrada';

export const LIMITES_FAIXA = [1000, 5000, 20000];
const D = (v: Prisma.Decimal | null | undefined) => dec(v ? tt(v) : 0);
export const proxima = (c: string) => {
  const [a, m] = c.split('-').map(Number);
  return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`;
};
export const anterior = (c: string) => {
  const [a, m] = c.split('-').map(Number);
  return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`;
};
/** No mês corrente, a disponibilidade conta só os dias já passados, para a ocupação não parecer baixa no meio do mês. */
const fracaoDoMes = (hoje: string) => {
  const [a, m, d] = hoje.split('-').map(Number);
  return d / new Date(Date.UTC(a, m, 0)).getUTCDate();
};
const faixaDe = (valor: Dec) => {
  const i = LIMITES_FAIXA.findIndex((l) => valor.lte(l));
  return conversaoPorFaixa([], LIMITES_FAIXA)[i === -1 ? LIMITES_FAIXA.length : i].faixa;
};
/** Descrição de operação normalizada para agrupar execuções ("Furação Ø20" = "furação  ø20"). */
export const chaveOperacao = (s: string) =>
  s
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
const MOTIVO_DO_ROTULO = Object.fromEntries(Object.entries(ROTULO_MOTIVO).map(([k, v]) => [v.toLowerCase(), k]));

/** Tabela publicada que valia na competência (a mais recente até ela; antes da primeira, a primeira). */
export function tabelaDaCompetencia(tabelas: TabelaCustos[], competencia: string) {
  const publicadas = tabelas.filter((t) => t.status !== 'RASCUNHO').sort((a, b) => (a.competencia === b.competencia ? a.versao - b.versao : a.competencia < b.competencia ? -1 : 1));
  return [...publicadas].reverse().find((t) => t.competencia <= competencia) ?? publicadas[0] ?? null;
}

const incluirFato = { ...incluirOs, orcamento: { select: { id: true, numero: true, vendedorId: true } } } satisfies Prisma.OrdemServicoInclude;

async function conclusao(db: Db, os: { id: string; entregueEm: Date | null; atualizadoEm: Date }) {
  const h = await db.osHistorico.findFirst({ where: { osId: os.id, evento: 'inspecao_aprovada' }, orderBy: { data: 'desc' } });
  return h?.data ?? os.entregueEm ?? os.atualizadoEm;
}

/** Fato de uma OS concluída ou entregue: orçado × real × real reavaliado com o custo-hora da tabela vigente. */
async function fatoDaOs(db: Db, os: OsCompleta & { orcamento: { vendedorId: string | null } | null }, vigente: ResultadoTabela | null, nomes: Map<string, string>) {
  const r = custoRealDa(os);
  const reavaliada = {
    ...os,
    operacoes: os.operacoes.map((o) => {
      const c = vigente?.centros.find((x) => x.id === o.centroId);
      return c ? { ...o, custoHora: pd(c.cheioHora) } : o;
    })
  };
  const rv = custoRealDa(reavaliada);
  const preco = tt(os.precoFinalLote);
  const margem = (custo: string) => margemReal({ preco, custoReal: custo, impostos: tt(os.impostos), comissao: tt(os.comissao) });
  const material = os.custos.filter((c) => c.categoria === 'material' || c.categoria === 'ferramental');
  const concluidaEm = await conclusao(db, os);
  const principal = [...r.operacoes].sort((a, b) => dec(b.horasOrcadas).comparedTo(dec(a.horasOrcadas)))[0];
  const centroId = principal ? os.operacoes.find((o) => o.id === principal.id)?.centroId ?? null : null;
  return {
    tenantId: os.tenantId,
    osId: os.id,
    numero: os.numero,
    competencia: local(concluidaEm).data.slice(0, 7),
    concluidaEm,
    entregueEm: os.entregueEm,
    prazo: os.prazo,
    status: os.status,
    clienteId: os.clienteId,
    clienteNome: os.cliente.nome,
    segmento: os.segmento,
    orcamentistaId: os.orcamento?.vendedorId ?? null,
    orcamentistaNome: os.orcamento?.vendedorId ? (nomes.get(os.orcamento.vendedorId) ?? null) : null,
    centroId,
    centroNome: centroId ? (os.operacoes.find((o) => o.centroId === centroId)?.centro.nome ?? null) : null,
    tabelaVersao: `${os.tabelaCustos.competencia} v${os.tabelaCustos.versao}`,
    preco: os.precoFinalLote,
    impostos: os.impostos,
    comissao: os.comissao,
    custoOrcado: pd(r.custoOrcado),
    custoReal: pd(r.custoReal),
    custoRealVigente: pd(rv.custoReal),
    horasOrcadas: pd(r.horasOrcadas),
    horasReais: pd(r.horasReais),
    materialOrcado: pd(txt(soma(material.map((c) => D(c.orcado))))),
    materialReal: pd(txt(soma(material.map((c) => D(c.real))))),
    margemOrcada: margem(r.custoOrcado) === null ? null : pd(margem(r.custoOrcado)!),
    margemReal: margem(r.custoReal) === null ? null : pd(margem(r.custoReal)!),
    margemRealVigente: margem(rv.custoReal) === null ? null : pd(margem(rv.custoReal)!),
    noPrazo: os.entregueEm ? local(os.entregueEm).data <= textoData(os.prazo) : null,
    naoQualidade: pd(r.custoNaoQualidade),
    atualizadoEm: new Date()
  };
}

/** Linhas de operação concluída, para desvio de horas e curva de aprendizado. */
function fatosOperacao(os: OsCompleta) {
  const r = custoRealDa(os);
  return os.operacoes
    .filter((o) => o.status === 'CONCLUIDA')
    .map((o) => {
      const ro = r.operacoes.find((x) => x.id === o.id)!;
      const fim = o.apontamentos.map((a) => a.fim).filter(Boolean).sort((a, b) => b!.getTime() - a!.getTime())[0] ?? os.atualizadoEm;
      const operador = o.apontamentos[0]?.colaboradorId ?? o.colaboradorId;
      const data = local(fim!).data;
      return {
        tenantId: os.tenantId,
        osId: os.id,
        operacaoId: o.id,
        operacao: o.descricao.trim().replace(/\s+/g, ' '),
        chave: chaveOperacao(o.descricao),
        centroId: o.centroId,
        centroNome: o.centro.nome,
        operadorId: operador ?? null,
        operadorNome: o.apontamentos.find((a) => a.colaboradorId === operador)?.colaborador.nome ?? o.colaborador?.nome ?? null,
        data: new Date(`${data}T00:00:00.000Z`),
        competencia: data.slice(0, 7),
        horasOrcadas: pd(ro.horasOrcadas),
        horasReais: pd(ro.horasReais),
        retrabalho: o.retrabalho,
        refugo: o.apontamentos.reduce((n, a) => n + a.refugo, 0)
      };
    });
}

/** Refaz os fatos de uma OS (evento de conclusão ou entrega). */
export async function atualizarFatoOs(db: Db, tenantId: string, osId: string) {
  const os = await db.ordemServico.findFirst({ where: { id: osId, tenantId }, include: incluirFato });
  await db.fatoOS.deleteMany({ where: { tenantId, osId } });
  await db.fatoOperacao.deleteMany({ where: { tenantId, osId } });
  if (!os || (os.status !== 'CONCLUIDA' && os.status !== 'ENTREGUE')) return;
  const vigente = await db.tabelaCustos.findFirst({ where: { tenantId, status: 'VIGENTE' } });
  const nomes = new Map((await db.usuario.findMany({ where: { tenantId }, select: { id: true, nome: true } })).map((u) => [u.id, u.nome]));
  await db.fatoOS.create({ data: await fatoDaOs(db, os, vigente ? resultadoDe(vigente) : null, nomes) });
  await db.fatoOperacao.createMany({ data: fatosOperacao(os) });
  await db.biEstado.upsert({ where: { tenantId }, create: { tenantId, atualizadoEm: new Date(), dados: json({}) }, update: { atualizadoEm: new Date() } });
}

/**
 * Refaz os modelos de leitura do tenant de forma idempotente, desde a competência informada
 * (padrão: últimos 13 meses). Também gera as notificações dos alertas de gestão, sem repetir no mês.
 */
export async function atualizarBI(db: Db, tenantId: string, desde = ultimasCompetencias(13)[0]) {
  const hoje = hojeLocal();
  const atual = hoje.slice(0, 7);
  const competencias: string[] = [];
  for (let c = desde; c <= atual; c = proxima(c)) competencias.push(c);
  const inicio = inicioDoDia(`${desde}-01`);
  const [tabelas, usuarios, centros, parametros] = await Promise.all([
    db.tabelaCustos.findMany({ where: { tenantId } }),
    db.usuario.findMany({ where: { tenantId }, select: { id: true, nome: true } }),
    db.centroTrabalho.findMany({ where: { tenantId }, include: { operadores: { include: { colaborador: true } } } }),
    db.parametros.findUniqueOrThrow({ where: { tenantId } })
  ]);
  const nomes = new Map(usuarios.map((u) => [u.id, u.nome]));
  const vigente = tabelas.find((t) => t.status === 'VIGENTE') ?? null;

  // OS e operações.
  const ordens = await db.ordemServico.findMany({ where: { tenantId, status: { in: ['CONCLUIDA', 'ENTREGUE'] } }, include: incluirFato });
  const fatos = [];
  for (const os of ordens) {
    const f = await fatoDaOs(db, os, vigente ? resultadoDe(vigente) : null, nomes);
    if (f.competencia >= desde) fatos.push(f);
  }
  const operacoes = ordens.flatMap(fatosOperacao).filter((o) => o.competencia >= desde);
  await db.fatoOS.deleteMany({ where: { tenantId, OR: [{ competencia: { gte: desde } }, { osId: { in: fatos.map((o) => o.osId) } }] } });
  await db.fatoOS.createMany({ data: fatos });
  await db.fatoOperacao.deleteMany({ where: { tenantId, OR: [{ competencia: { gte: desde } }, { operacaoId: { in: operacoes.map((o) => o.operacaoId) } }] } });
  await db.fatoOperacao.createMany({ data: operacoes });

  // Centros por mês.
  const [apontamentos, insumos, custosFixos, centrosCusto] = await Promise.all([
    db.apontamento.findMany({ where: { tenantId, fim: { gte: inicio } }, include: { operacao: { select: { centroId: true, retrabalho: true } } } }),
    db.movimento.findMany({ where: { tenantId, tipo: 'SAIDA_CENTRO', ordemManutencaoId: null, data: { gte: inicio } } }),
    db.titulo.findMany({ where: { tenantId, tipo: 'PAGAR', competencia: { gte: desde }, status: { notIn: ['CANCELADO', 'RENEGOCIADO'] } } }),
    db.centroCusto.findMany({ where: { tenantId, compoeCustoFixo: true } })
  ]);
  const fixoPorMes = (c: string) => soma(custosFixos.filter((t) => t.competencia === c && centrosCusto.some((cc) => cc.id === t.centroCustoId)).map((t) => D(t.valor)));
  const linhasCentro = [];
  for (const c of centros) {
    const criado = local(c.criadoEm).data.slice(0, 7);
    const manutencao = await custoManutencaoPorMes(db, tenantId, c.id, competencias);
    const maoDeObra = soma(
      await Promise.all(c.operadores.filter((o) => o.colaborador.ativo).map(async (o) => dec((await custoDoColaborador(db, tenantId, o.colaborador)).custoMensal).times(tt(o.alocacao))))
    );
    for (const comp of competencias.filter((x) => x >= criado)) {
      const tabela = tabelaDaCompetencia(tabelas, comp);
      const rc = tabela ? resultadoDe(tabela).centros.find((x) => x.id === c.id) : undefined;
      const dela = apontamentos.filter((a) => a.operacao.centroId === c.id && a.fim && local(a.fim).data.slice(0, 7) === comp);
      const insumo = soma(insumos.filter((m) => m.centroId === c.id && local(m.data).data.slice(0, 7) === comp).map((m) => D(m.valor).neg()));
      const rateio = rc ? fixoPorMes(comp).times(rc.pesoRateio) : dec(0);
      const energia = dec(rc?.composicao.energia ?? 0);
      const depreciacao = dec(rc?.composicao.depreciacao ?? 0);
      const man = manutencao.get(comp) ?? dec(0);
      linhasCentro.push({
        tenantId,
        centroId: c.id,
        centroNome: c.nome,
        competencia: comp,
        horasDisponiveis: pd(txt(dec(await horasReaisDoCentro(db, tenantId, c, comp)).times(comp === atual ? fracaoDoMes(hoje) : 1))),
        horasApontadas: pd(txt(soma(dela.map((a) => D(a.horas))))),
        custoMaoDeObra: pd(txt(maoDeObra)),
        custoManutencao: pd(txt(man)),
        custoInsumos: pd(txt(insumo)),
        custoEnergia: pd(txt(energia)),
        custoDepreciacao: pd(txt(depreciacao)),
        custoRateio: pd(txt(rateio)),
        custoMes: pd(txt(soma([maoDeObra, man, insumo, energia, depreciacao, rateio]))),
        custoHoraTabelado: pd(rc?.cheioHora ?? '0'),
        refugo: dela.reduce((n, a) => n + a.refugo, 0),
        retrabalhoHoras: pd(txt(soma(dela.filter((a) => a.operacao.retrabalho).map((a) => D(a.horas)))))
      });
    }
  }
  await db.fatoCentroMes.deleteMany({ where: { tenantId, competencia: { gte: desde } } });
  await db.fatoCentroMes.createMany({ data: linhasCentro });

  // Comercial: um fato por orçamento enviado.
  const orcs = await db.orcamento.findMany({ where: { tenantId, enviadoEm: { not: null } } });
  const ops = await db.oportunidade.findMany({ where: { tenantId, orcamentoId: { in: orcs.map((o) => o.id) } }, select: { orcamentoId: true, motivoPerda: true } });
  const comerciais = orcs
    .map((o) => {
      const decidido = ['APROVADO', 'CONVERTIDO', 'RECUSADO', 'EXPIRADO'].includes(o.status);
      const rotulo = (o.motivoRecusa ?? '').split(/[:(]/)[0].trim().toLowerCase();
      return {
        tenantId,
        orcamentoId: o.id,
        numero: o.numero,
        competencia: local(o.enviadoEm!).data.slice(0, 7),
        clienteId: o.clienteId,
        segmento: o.segmento,
        vendedorId: o.vendedorId,
        vendedorNome: o.vendedorId ? (nomes.get(o.vendedorId) ?? null) : null,
        valor: o.precoFinalLote,
        faixa: faixaDe(D(o.precoFinalLote)),
        status: o.status,
        decidido,
        aprovado: o.status === 'APROVADO' || o.status === 'CONVERTIDO',
        motivoPerda: o.status === 'RECUSADO' ? (ops.find((x) => x.orcamentoId === o.id)?.motivoPerda ?? MOTIVO_DO_ROTULO[rotulo] ?? 'OUTRO') : null
      };
    })
    .filter((f) => f.competencia >= desde);
  await db.fatoComercialMes.deleteMany({ where: { tenantId, OR: [{ competencia: { gte: desde } }, { orcamentoId: { in: comerciais.map((o) => o.orcamentoId) } }] } });
  await db.fatoComercialMes.createMany({ data: comerciais });

  // Fotografia operacional (status, paradas, inadimplência, NPS, estoque) para os painéis não lerem o transacional.

  // Alertas de gestão viram notificações (uma vez por mês e chave).
  const recentes = await db.fatoOS.findMany({ where: { tenantId, margemReal: { not: null } }, orderBy: { concluidaEm: 'asc' } });
  const meses = await db.fatoCentroMes.findMany({ where: { tenantId, competencia: { in: [anterior(atual), atual] } }, orderBy: { competencia: 'asc' } });
  const alertas = alertasGestao({
    osRecentes: recentes.map((f) => ({ numero: f.numero, margemReal: tt(f.margemReal!) })),
    margemMinima: tt(parametros.margemMinima),
    centros: centros.map((c) => ({
      centroId: c.id,
      nome: c.nome,
      meses: meses.filter((m) => m.centroId === c.id).map((m) => {
        const i = indicadoresCentro({ ...m, horasDisponiveis: tt(m.horasDisponiveis), horasApontadas: tt(m.horasApontadas), custoMes: tt(m.custoMes), custoHoraTabelado: tt(m.custoHoraTabelado), custoManutencao: tt(m.custoManutencao) });
        return { ocupacao: i.ocupacao, desvioCustoHora: i.desvioCustoHora };
      })
    }))
  });
  const dados = { ...(await fotografia(db, tenantId, ultimasCompetencias(13))), alertas };
  const atualizadoEm = new Date();
  await db.biEstado.upsert({ where: { tenantId }, create: { tenantId, atualizadoEm, dados: json(dados) }, update: { atualizadoEm, dados: json(dados) } });
  for (const a of alertas) {
    await notificar(db, tenantId, { permissoes: ['bi.visualizar'], tipo: 'ATENCAO', titulo: 'Alerta de gestão', mensagem: a.mensagem, link: '/bi/gestao', chave: `bi-${a.codigo}-${a.chave}-${atual}` });
  }
  return { fatos: { os: fatos.length, operacoes: operacoes.length, centroMes: linhasCentro.length, comercial: comerciais.length }, atualizadoEm, alertas };
}

async function fotografia(db: Db, tenantId: string, competencias: string[]) {
  const hoje = hojeLocal();
  const [porStatus, atrasadas, pausas, titulos, avaliacoes, itens, movs] = await Promise.all([
    db.ordemServico.groupBy({ by: ['status'], where: { tenantId }, _count: { _all: true } }),
    db.ordemServico.count({ where: { tenantId, prazo: { lt: new Date(`${hoje}T00:00:00.000Z`) }, status: { notIn: ['ENTREGUE', 'CANCELADA'] } } }),
    db.ocorrencia.findMany({ where: { tenantId, tipo: 'PAUSA', inicio: { gte: inicioDoDia(`${competencias[0]}-01`) } } }),
    db.titulo.findMany({ where: { tenantId, tipo: 'RECEBER', status: { in: ['ABERTO', 'PARCIAL'] } } }),
    db.avaliacaoNps.findMany({ where: { tenantId } }),
    db.item.findMany({ where: { tenantId, ativo: true, tipo: { not: 'SERVICO_EXTERNO' } }, include: { saldos: true } }),
    db.movimento.findMany({ where: { tenantId, tipo: { in: ['SAIDA_OS', 'SAIDA_CENTRO', 'PERDA'] }, estornado: false } })
  ]);
  const paradas = new Map<string, { competencia: string; motivo: string; horas: Dec; ocorrencias: number }>();
  for (const p of pausas) {
    const comp = local(p.inicio).data.slice(0, 7);
    const k = `${comp}|${p.motivo ?? 'OUTRO'}`;
    const atualP = paradas.get(k) ?? { competencia: comp, motivo: p.motivo ?? 'OUTRO', horas: dec(0), ocorrencias: 0 };
    const horas = p.horas ? D(p.horas) : dec((Date.now() - p.inicio.getTime()) / 3_600_000);
    paradas.set(k, { ...atualP, horas: atualP.horas.plus(horas), ocorrencias: atualP.ocorrencias + 1 });
  }
  const saldo = (t: { valor: Prisma.Decimal; valorPago: Prisma.Decimal }) => D(t.valor).minus(D(t.valorPago));
  const desde3 = somarDias(hoje, -90);
  return {
    osPorStatus: Object.fromEntries(porStatus.map((g) => [g.status, g._count._all])),
    atrasadas,
    paradas: [...paradas.values()].map((p) => ({ ...p, horas: p.horas.toFixed(2) })),
    receber: {
      aReceber: soma(titulos.map(saldo)).toFixed(2),
      vencido: soma(titulos.filter((t) => textoData(t.vencimento) < hoje).map(saldo)).toFixed(2)
    },
    nps: {
      respostas: avaliacoes.length,
      promotores: avaliacoes.filter((a) => a.nota >= 9).length,
      detratores: avaliacoes.filter((a) => a.nota <= 6).length
    },
    estoque: itens.map((i) => {
      const meus = movs.filter((m) => m.itemId === i.id);
      const recentes = meus.filter((m) => local(m.data).data >= desde3);
      const ultima = meus.map((m) => m.data).sort((a, b) => b.getTime() - a.getTime())[0];
      return {
        itemId: i.id,
        codigo: i.codigo,
        descricao: i.descricao,
        consumo3m: soma(recentes.map((m) => D(m.valor).neg())).toFixed(2),
        estoqueValor: soma(i.saldos.map((s) => D(s.fisico))).times(D(i.custoMedio)).toFixed(2),
        diasParado: ultima ? Math.round((Date.now() - ultima.getTime()) / 86_400_000) : null
      };
    })
  };
}
