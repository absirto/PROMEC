import { Injectable } from '@nestjs/common';
import { FatoCentroMes, FatoOperacao, FatoOS, Prisma } from '@prisma/client';
import {
  agruparOS,
  conversaoPorFaixa,
  curvaABC,
  curvaAprendizado,
  dec,
  desvio,
  giroEstoque,
  horasParaEquilibrio,
  indicadoresCentro,
  inadimplencia,
  soma,
  txt,
  type AlertaGestao,
  type FatoOS as FatoMotor
} from '@promec/motor';
import { tt } from '../comum/decimal';
import { invalido, naoEncontrado } from '../comum/erros';
import { FinanceiroService } from '../financeiro/financeiro.service';
import { hojeLocal, somarDias, textoData } from '../planejamento/calendario';
import { PrismaService } from '../prisma/prisma.service';
import { ultimasCompetencias } from '../rh/rh.service';
import { resultadoDe } from '../tabelas-custos/entrada';
import { anterior, atualizarBI, LIMITES_FAIXA, proxima } from './bi-core';

export interface FiltroBI {
  de?: string;
  ate?: string;
  segmento?: string;
  base?: string;
}

interface Estado {
  osPorStatus: Record<string, number>;
  atrasadas: number;
  paradas: { competencia: string; motivo: string; horas: string; ocorrencias: number }[];
  receber: { aReceber: string; vencido: string };
  nps: { respostas: number; promotores: number; detratores: number };
  alertas: AlertaGestao[];
  estoque: { itemId: string; codigo: string; descricao: string; consumo3m: string; estoqueValor: string; diasParado: number | null }[];
}

const RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const n = (v: Prisma.Decimal | null) => (v === null ? null : tt(v));
const D = (v: Prisma.Decimal | null | undefined) => dec(v ? tt(v) : 0);
const RECALIBRAR = dec('0.15');
const ROTULO_PARADA: Record<string, string> = {
  FALTA_PECA: 'Falta de peça',
  AGUARDANDO_CLIENTE: 'Aguardando cliente',
  QUEBRA: 'Quebra de máquina',
  FALTA_OPERADOR: 'Falta de operador',
  OUTRO: 'Outro motivo'
};

@Injectable()
export class BiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly financeiro: FinanceiroService
  ) {}

  async atualizar(tenantId: string, desde?: string) {
    if (desde !== undefined && !RE.test(desde)) throw invalido('Informe a competência inicial no formato AAAA-MM.');
    const r = await atualizarBI(this.prisma, tenantId, desde);
    return { fatos: r.fatos, atualizadoEm: r.atualizadoEm.toISOString() };
  }

  async gestao(tenantId: string, f: FiltroBI) {
    const { de, ate, competencias, atualizadoEm } = await this.periodo(tenantId, f);
    const [fatos, centros, p, estado] = await Promise.all([this.fatos(tenantId, de, ate, f), this.centrosMes(tenantId, ate, ate), this.parametros(tenantId), this.estado(tenantId)]);
    const serie = competencias.map((c) => {
      const g = agruparOS(fatos.filter((x) => x.competencia === c), () => c)[0];
      return { competencia: c, margem: g?.margemReal ?? null, receita: g?.receita ?? '0.00' };
    });
    const doMes = fatos.filter((x) => x.competencia === ate);
    const horas = soma(doMes.map((x) => dec(x.horasReais)));
    const variavel = soma(doMes.map((x) => dec(x.materialReal).plus(dec(x.preco).times(dec(x.impostos as string).plus(dec(x.comissao as string))))));
    const custoFixo = soma(centros.map((c) => D(c.custoMes).minus(D(c.custoInsumos))));
    const hoje = hojeLocal();
    const [dre, fluxo] = await Promise.all([this.financeiro.dre(tenantId, hoje.slice(0, 7), f.segmento), this.financeiro.fluxo(tenantId, somarDias(hoje, 90), 'dia')]);
    const saldoEm = (dias: number) => fluxo.pontos.find((x) => x.inicio === somarDias(hoje, dias))?.saldoFinal ?? fluxo.pontos[fluxo.pontos.length - 1]?.saldoFinal ?? fluxo.saldoAtual;
    return {
      atualizadoEm,
      competencia: ate,
      margemAlvo: tt(p.margemAlvo),
      margemMinima: tt(p.margemMinima),
      margemRealMes: serie[serie.length - 1]?.margem ?? null,
      margemRealSerie: serie,
      dre,
      pontoEquilibrio: dre.pontoEquilibrio,
      receitaMes: dre.receitaBruta,
      horasParaEquilibrio: horas.gt(0)
        ? horasParaEquilibrio({ custoFixo: custoFixo.toFixed(2), precoMedioHora: soma(doMes.map((x) => dec(x.preco))).div(horas).toFixed(6), custoMarginalMedio: variavel.div(horas).toFixed(6) })
        : null,
      horasVendidas: soma(doMes.map((x) => dec(x.horasOrcadas))).toFixed(2),
      ocupacao: centros.map((c) => ({ centro: { id: c.centroId, nome: c.centroNome }, ocupacao: this.indicadores(c).ocupacao })),
      caixa: { saldo: fluxo.saldoAtual, caixa30: saldoEm(30), caixa60: saldoEm(60), caixa90: saldoEm(90) },
      alertas: estado?.alertas ?? [],
      inadimplencia: estado ? inadimplencia(estado.receber.vencido, estado.receber.aReceber) : null
    };
  }

  async orcamentos(tenantId: string, f: FiltroBI) {
    const { de, ate, atualizadoEm } = await this.periodo(tenantId, f);
    const [fatos, ops, todasOps] = await Promise.all([
      this.fatos(tenantId, de, ate, f),
      this.operacoes(tenantId, de, ate, f.segmento),
      this.prisma.fatoOperacao.findMany({ where: { tenantId }, orderBy: [{ data: 'asc' }, { operacaoId: 'asc' }] })
    ]);
    const porOrcamentista = agruparOS(fatos, (x) => (x.orcamentistaId as string | null) ?? 'sem-orcamentista').map((g) => ({
      ...g,
      nome: g.chave === 'sem-orcamentista' ? 'Sem orçamentista' : (fatos.find((x) => x.orcamentistaId === g.chave)?.orcamentistaNome as string)
    }));
    const porCentro = agrupar(ops, (o) => o.centroId).map(([, os]) => ({
      centro: { id: os[0].centroId, nome: os[0].centroNome },
      desvioHoras: desvioDe(os),
      operacoes: os.length
    }));
    const porOperacao = agrupar(ops, (o) => `${o.chave}|${o.centroId}`)
      .map(([chave, os]) => ({
        chave,
        operacao: os[os.length - 1].operacao,
        centro: { id: os[0].centroId, nome: os[0].centroNome },
        execucoes: os.length,
        desvioHoras: desvioDe(os),
        curva: curvaAprendizado(os.map((o) => ({ data: textoData(o.data), horasReais: tt(o.horasReais), horasOrcadas: tt(o.horasOrcadas) })))
      }))
      .sort((a, b) => b.execucoes - a.execucoes || (a.operacao < b.operacao ? -1 : 1));
    const piores = fatos
      .filter((x) => x.margemReal !== null && x.margemOrcada !== null)
      .map((x) => ({ osId: x.osId as string, numero: x.numero as string, cliente: { id: x.clienteId as string, nome: x.clienteNome as string }, preco: x.preco as string, margemOrcada: x.margemOrcada as string, margemReal: x.margemReal as string, desvioMargem: txt(dec(x.margemReal).minus(dec(x.margemOrcada))) }))
      .sort((a, b) => dec(a.desvioMargem).comparedTo(dec(b.desvioMargem)))
      .slice(0, 10);
    return { atualizadoEm, porOrcamentista, porCentro, porOperacao, piores, recalibracoes: recalibracoes(todasOps) };
  }

  async producao(tenantId: string, f: FiltroBI) {
    const { de, ate, competencias, atualizadoEm } = await this.periodo(tenantId, f);
    const [fatos, ops, estado] = await Promise.all([this.fatos(tenantId, de, ate, f), this.operacoes(tenantId, de, ate, f.segmento), this.estado(tenantId)]);
    const prazos = fatos.filter((x) => x.noPrazo !== null);
    const paradas = agrupar(
      (estado?.paradas ?? []).filter((p) => p.competencia >= de && p.competencia <= ate),
      (p) => p.motivo
    )
      .map(([motivo, ps]) => ({ motivo, rotulo: ROTULO_PARADA[motivo] ?? motivo, horas: soma(ps.map((p) => dec(p.horas))).toFixed(2), ocorrencias: ps.reduce((s, p) => s + p.ocorrencias, 0) }))
      .sort((a, b) => dec(b.horas).comparedTo(dec(a.horas)));
    const retrabalho = (chave: (o: FatoOperacao) => string | null, ref: (o: FatoOperacao) => { id: string | null; nome: string | null }) =>
      agrupar(ops.filter((o) => chave(o) !== null), (o) => chave(o)!)
        .map(([, os]) => {
          const horas = soma(os.map((o) => D(o.horasReais)));
          const rt = soma(os.filter((o) => o.retrabalho).map((o) => D(o.horasReais)));
          return { ...ref(os[0]), operacoes: os.length, horas: horas.toFixed(2), retrabalhoHoras: rt.toFixed(2), taxa: horas.gt(0) ? txt(rt.div(horas)) : null, refugo: os.reduce((s, o) => s + o.refugo, 0) };
        })
        .sort((a, b) => dec(b.retrabalhoHoras).comparedTo(dec(a.retrabalhoHoras)));
    return {
      atualizadoEm,
      osPorStatus: estado?.osPorStatus ?? {},
      atrasadas: estado?.atrasadas ?? 0,
      pontualidade: prazos.length ? txt(dec(prazos.filter((x) => x.noPrazo).length).div(prazos.length)) : null,
      paradasPorMotivo: paradas,
      retrabalhoPorCentro: retrabalho(
        (o) => o.centroId,
        (o) => ({ id: o.centroId, nome: o.centroNome })
      ).map(({ id, nome, ...r }) => ({ centro: { id, nome }, ...r })),
      retrabalhoPorOperador: retrabalho(
        (o) => o.operadorId,
        (o) => ({ id: o.operadorId, nome: o.operadorNome })
      ).map(({ id, nome, ...r }) => ({ operador: { id, nome }, ...r })),
      naoQualidadeSerie: competencias.map((c) => {
        const doMes = fatos.filter((x) => x.competencia === c);
        const valor = soma(doMes.map((x) => dec(x.naoQualidade as string)));
        const receita = soma(doMes.map((x) => dec(x.preco)));
        return { competencia: c, valor: valor.toFixed(2), receita: receita.toFixed(2), percentual: receita.gt(0) ? txt(valor.div(receita)) : null };
      })
    };
  }

  async comercial(tenantId: string, f: FiltroBI) {
    const { de, ate, atualizadoEm } = await this.periodo(tenantId, f);
    const [orcs, fatos, estado] = await Promise.all([
      this.prisma.fatoComercialMes.findMany({ where: { tenantId, competencia: { gte: de, lte: ate }, ...(f.segmento ? { segmento: f.segmento } : {}) }, orderBy: { numero: 'asc' } }),
      this.fatos(tenantId, de, ate, f),
      this.estado(tenantId)
    ]);
    const valor = (os: typeof orcs) => soma(os.map((o) => D(o.valor))).toFixed(2);
    const etapa = (chave: string, rotulo: string, os: typeof orcs) => ({ chave, rotulo, quantidade: os.length, valor: valor(os) });
    const aprovados = orcs.filter((o) => o.aprovado);
    const recusados = orcs.filter((o) => o.decidido && !o.aprovado);
    const entrada = (os: typeof orcs) => os.map((o) => ({ valor: tt(o.valor), decidido: o.decidido, aprovado: o.aprovado }));
    const vendedores = agrupar(orcs, (o) => o.vendedorId ?? 'sem-vendedor').map(([id, os]) => {
      const decididos = os.filter((o) => o.decidido);
      const ap = decididos.filter((o) => o.aprovado);
      return {
        vendedor: { id: id === 'sem-vendedor' ? null : id, nome: os[0].vendedorNome ?? 'Sem vendedor' },
        enviados: os.length,
        decididos: decididos.length,
        aprovados: ap.length,
        conversao: decididos.length ? txt(dec(ap.length).div(decididos.length)) : null,
        valor: valor(ap)
      };
    });
    const motivos = agrupar(recusados, (o) => o.motivoPerda ?? 'OUTRO')
      .map(([motivo, os]) => ({ motivo, quantidade: os.length, valor: valor(os) }))
      .sort((a, b) => b.quantidade - a.quantidade);
    const comNome = (chave: (x: FatoMotor) => string, nome: (x: FatoMotor) => string) =>
      agruparOS(fatos, chave).map((g) => ({ ...g, nome: nome(fatos.find((x) => chave(x) === g.chave)!) }));
    const nps = estado?.nps;
    return {
      atualizadoEm,
      funil: [
        etapa('enviados', 'Enviados', orcs),
        etapa('emNegociacao', 'Aguardando decisão', orcs.filter((o) => !o.decidido)),
        etapa('aprovados', 'Aprovados', aprovados),
        etapa('recusados', 'Recusados ou expirados', recusados)
      ],
      conversaoPorFaixa: conversaoPorFaixa(entrada(orcs), LIMITES_FAIXA),
      conversaoPorVendedor: vendedores,
      motivosPerda: motivos,
      rentabilidadeClientes: comNome(
        (x) => x.clienteId as string,
        (x) => x.clienteNome as string
      ).slice(0, 20),
      rentabilidadeSegmento: comNome(
        (x) => x.segmento as string,
        (x) => x.segmento as string
      ),
      inadimplencia: estado ? { percentual: inadimplencia(estado.receber.vencido, estado.receber.aReceber), vencido: estado.receber.vencido, aReceber: estado.receber.aReceber } : null,
      nps: nps
        ? { nps: nps.respostas ? txt(dec(nps.promotores - nps.detratores).times(100).div(nps.respostas).toDecimalPlaces(1)) : null, respostas: nps.respostas, promotores: nps.promotores, detratores: nps.detratores }
        : null
    };
  }

  async custos(tenantId: string, f: FiltroBI) {
    const { de, ate, atualizadoEm } = await this.periodo(tenantId, f);
    const [meses, tabelas, estado] = await Promise.all([
      this.centrosMes(tenantId, de, ate),
      this.prisma.tabelaCustos.findMany({ where: { tenantId, status: { in: ['VIGENTE', 'ENCERRADA'] } }, orderBy: [{ competencia: 'asc' }, { versao: 'asc' }] }),
      this.estado(tenantId)
    ]);
    const vigente = tabelas.find((t) => t.status === 'VIGENTE');
    const rv = vigente ? resultadoDe(vigente) : null;
    const centros = agrupar(meses, (m) => m.centroId).map(([centroId, ms]) => {
      const serie = ms.map((m) => this.indicadores(m));
      const c = rv?.centros.find((x) => x.id === centroId);
      return {
        centroId,
        centro: { id: centroId, nome: ms[0].centroNome },
        composicaoHora: c?.composicaoHora ?? null,
        serie,
        desvioCustoHora: serie[serie.length - 1]?.desvioCustoHora ?? null
      };
    });
    const variacaoVersoes = tabelas.flatMap((t, i) =>
      resultadoDe(t).centros.map((c) => {
        const ant = tabelas
          .slice(0, i)
          .reverse()
          .map((x) => resultadoDe(x).centros.find((y) => y.id === c.id))
          .find(Boolean);
        return { competencia: t.competencia, versao: t.versao, centro: { id: c.id, nome: c.nome }, cheioHora: c.cheioHora, variacao: ant ? desvio(c.cheioHora, ant.cheioHora) : null };
      })
    );
    const estoque = estado?.estoque ?? [];
    const abc = curvaABC(estoque.filter((i) => dec(i.consumo3m).gt(0)).map((i) => ({ id: i.itemId, valor: i.consumo3m }))).map((a) => {
      const i = estoque.find((x) => x.itemId === a.id)!;
      return { ...a, item: { id: i.itemId, codigo: i.codigo, nome: i.descricao } };
    });
    const giro = estoque
      .filter((i) => dec(i.estoqueValor).gt(0) || dec(i.consumo3m).gt(0))
      .map((i) => ({ item: { id: i.itemId, codigo: i.codigo, nome: i.descricao }, consumo: i.consumo3m, estoque: i.estoqueValor, giro: giroEstoque(i.consumo3m, i.estoqueValor), diasParado: i.diasParado }));
    return { atualizadoEm, centros, variacaoVersoes, abc, giro };
  }

  async os(tenantId: string, id: string) {
    const fato = await this.prisma.fatoOS.findFirst({ where: { tenantId, osId: id } });
    if (!fato) throw naoEncontrado('o fato de BI dessa OS. Ela precisa estar concluída ou entregue', 'BI_SEM_FATO');
    const estado = await this.prisma.biEstado.findUnique({ where: { tenantId } });
    return { ...saidaFato(fato), atualizadoEm: (estado?.atualizadoEm ?? fato.atualizadoEm).toISOString() };
  }

  async relatorioMensal(tenantId: string, competencia?: string) {
    const comp = competencia ?? anterior(hojeLocal().slice(0, 7));
    if (!RE.test(comp)) throw invalido('Informe a competência no formato AAAA-MM.');
    const ant = anterior(comp);
    const [empresa, p, fatosAtual, fatosAnt, centros, centrosAnt, com, comAnt, ops, estado, bi] = await Promise.all([
      this.prisma.empresa.findUniqueOrThrow({ where: { id: tenantId }, select: { nome: true } }),
      this.parametros(tenantId),
      this.fatos(tenantId, comp, comp, {}),
      this.fatos(tenantId, ant, ant, {}),
      this.centrosMes(tenantId, comp, comp),
      this.centrosMes(tenantId, ant, ant),
      this.prisma.fatoComercialMes.findMany({ where: { tenantId, competencia: comp } }),
      this.prisma.fatoComercialMes.findMany({ where: { tenantId, competencia: ant } }),
      this.prisma.fatoOperacao.findMany({ where: { tenantId }, orderBy: [{ data: 'asc' }, { operacaoId: 'asc' }] }),
      this.estado(tenantId),
      this.prisma.biEstado.findUnique({ where: { tenantId } })
    ]);
    const g = (fs: FatoMotor[]) => agruparOS(fs, () => 'x')[0] ?? null;
    const [ga, gb] = [g(fatosAtual), g(fatosAnt)];
    const ocupacao = (ms: FatoCentroMes[]) => {
      const disp = soma(ms.map((m) => D(m.horasDisponiveis)));
      return disp.gt(0) ? txt(soma(ms.map((m) => D(m.horasApontadas))).div(disp)) : null;
    };
    const desvioCh = (ms: FatoCentroMes[]) => {
      const ap = soma(ms.map((m) => D(m.horasApontadas)));
      const tab = soma(ms.map((m) => D(m.custoHoraTabelado).times(D(m.horasApontadas))));
      return tab.gt(0) ? txt(soma(ms.map((m) => D(m.custoMes))).div(ap).div(tab.div(ap)).minus(1)) : null;
    };
    const conversao = (os: typeof com) => {
      const d = os.filter((o) => o.decidido);
      return d.length ? txt(dec(d.filter((o) => o.aprovado).length).div(d.length)) : null;
    };
    const minima = dec(tt(p.margemMinima));
    const alvo = dec(tt(p.margemAlvo));
    const sit = (v: string | null, bom: (x: ReturnType<typeof dec>) => boolean, ruim: (x: ReturnType<typeof dec>) => boolean) =>
      v === null ? null : bom(dec(v)) ? 'ok' : ruim(dec(v)) ? 'ruim' : 'atencao';
    const ind = (chave: string, nome: string, formato: string, valor: string | null, anteriorV: string | null, situacao: string | null) => ({
      chave,
      nome,
      formato,
      valor,
      anterior: anteriorV,
      variacao: valor === null || anteriorV === null ? null : formato === 'pct' ? txt(dec(valor).minus(anteriorV)) : desvio(valor, anteriorV),
      situacao
    });
    const recal = recalibracoes(ops);
    const indicadores = [
      ind('receita', 'Receita das OS concluídas', 'brl', ga?.receita ?? '0.00', gb?.receita ?? '0.00', null),
      ind('margemReal', 'Margem real', 'pct', ga?.margemReal ?? null, gb?.margemReal ?? null, sit(ga?.margemReal ?? null, (x) => x.gte(alvo), (x) => x.lt(minima))),
      ind('erroMargem', 'Diferença entre margem real e orçada', 'pct', ga?.desvioMargem ?? null, gb?.desvioMargem ?? null, sit(ga?.desvioMargem ?? null, (x) => x.gte(-0.02), (x) => x.lt(-0.05))),
      ind('desvioHoras', 'Desvio de horas', 'pct', ga?.desvioHoras ?? null, gb?.desvioHoras ?? null, sit(ga?.desvioHoras ?? null, (x) => x.lte(0.05), (x) => x.gt(0.15))),
      ind('pontualidade', 'Entregas no prazo', 'pct', ga?.pontualidade ?? null, gb?.pontualidade ?? null, sit(ga?.pontualidade ?? null, (x) => x.gte(0.9), (x) => x.lt(0.75))),
      ind('ocupacao', 'Ocupação dos centros', 'pct', ocupacao(centros), ocupacao(centrosAnt), sit(ocupacao(centros), (x) => x.gte(0.75), (x) => x.lt(0.6))),
      ind('desvioCustoHora', 'Custo-hora efetivo × tabelado', 'pct', desvioCh(centros), desvioCh(centrosAnt), sit(desvioCh(centros), (x) => x.lte(0.05), (x) => x.gt(0.1))),
      ind('conversao', 'Conversão de orçamentos', 'pct', conversao(com), conversao(comAnt), sit(conversao(com), (x) => x.gte(0.5), (x) => x.lt(0.3))),
      ind('naoQualidade', 'Custo da não-qualidade', 'brl', ga?.naoQualidade ?? '0.00', gb?.naoQualidade ?? '0.00', null),
      ind('osConcluidas', 'OS concluídas', 'num', String(fatosAtual.length), String(fatosAnt.length), null)
    ];
    const pctTxt = (v: string | null) => (v === null ? 'sem dados' : `${dec(v).times(100).toDecimalPlaces(1).toFixed(1).replace('.', ',')}%`);
    const brl = (v: string) => `R$ ${dec(v).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
    const [ano, mes] = comp.split('-');
    const nomeMes = new Date(Date.UTC(Number(ano), Number(mes) - 1, 15)).toLocaleDateString('pt-BR', { month: 'long', timeZone: 'UTC' });
    const texto = [
      `Resumo de ${nomeMes} de ${ano} da ${empresa.nome}.`,
      fatosAtual.length
        ? `Foram concluídas ${fatosAtual.length} OS, somando ${brl(ga!.receita)} de receita, com margem real de ${pctTxt(ga!.margemReal)} contra ${pctTxt(ga!.margemOrcada)} orçada.`
        : 'Nenhuma OS foi concluída no mês.',
      ga?.desvioHoras ? `As horas reais ficaram ${pctTxt(txt(dec(ga.desvioHoras).abs()))} ${dec(ga.desvioHoras).gte(0) ? 'acima' : 'abaixo'} do orçado e ${pctTxt(ga.pontualidade)} das entregas saíram no prazo.` : null,
      ocupacao(centros) === null ? 'Ainda não há dados para calcular a ocupação dos centros neste mês.' : `A ocupação média dos centros foi de ${pctTxt(ocupacao(centros))}.`,
      recal.length ? `Há ${recal.length === 1 ? '1 tempo padrão' : `${recal.length} tempos padrão`} para recalibrar, a começar por ${recal[0].operacao}.` : 'Nenhum tempo padrão precisa de recalibração.',
      estado && dec(estado.receber.vencido).gt(0) ? `Há ${brl(estado.receber.vencido)} a receber vencidos.` : null
    ]
      .filter(Boolean)
      .join(' ');
    return { atualizadoEm: bi?.atualizadoEm.toISOString() ?? null, competencia: comp, empresa: empresa.nome, indicadores, recalibracoesPendentes: recal, texto };
  }

  private async periodo(tenantId: string, f: FiltroBI) {
    for (const c of [f.de, f.ate]) if (c !== undefined && c !== '' && !RE.test(c)) throw invalido('Informe as competências no formato AAAA-MM.');
    if (f.base && f.base !== 'original' && f.base !== 'vigente') throw invalido("A base deve ser 'original' ou 'vigente'.");
    const ate = f.ate || hojeLocal().slice(0, 7);
    const de = f.de || ultimasCompetencias(6, ate)[0];
    if (de > ate) throw invalido('A competência inicial precisa ser anterior ou igual à final.');
    const competencias: string[] = [];
    for (let c = de; c <= ate; c = proxima(c)) competencias.push(c);
    let estado = await this.prisma.biEstado.findUnique({ where: { tenantId } });
    if (!estado) {
      await atualizarBI(this.prisma, tenantId);
      estado = await this.prisma.biEstado.findUniqueOrThrow({ where: { tenantId } });
    }
    return { de, ate, competencias, atualizadoEm: estado.atualizadoEm.toISOString() };
  }

  private async fatos(tenantId: string, de: string, ate: string, f: FiltroBI): Promise<FatoMotor[]> {
    const fatos = await this.prisma.fatoOS.findMany({ where: { tenantId, competencia: { gte: de, lte: ate }, ...(f.segmento ? { segmento: f.segmento } : {}) }, orderBy: { concluidaEm: 'asc' } });
    return fatos.map((x) => {
      const s = saidaFato(x);
      return f.base === 'vigente' ? { ...s, id: x.osId, custoReal: s.custoRealVigente, margemReal: s.margemRealVigente } : { ...s, id: x.osId };
    }) as FatoMotor[];
  }

  private async operacoes(tenantId: string, de: string, ate: string, segmento?: string) {
    const ops = await this.prisma.fatoOperacao.findMany({ where: { tenantId, competencia: { gte: de, lte: ate } }, orderBy: [{ data: 'asc' }, { operacaoId: 'asc' }] });
    if (!segmento) return ops;
    const ids = new Set((await this.prisma.fatoOS.findMany({ where: { tenantId, segmento }, select: { osId: true } })).map((x) => x.osId));
    return ops.filter((o) => ids.has(o.osId));
  }

  private centrosMes(tenantId: string, de: string, ate: string) {
    return this.prisma.fatoCentroMes.findMany({ where: { tenantId, competencia: { gte: de, lte: ate } }, orderBy: [{ centroNome: 'asc' }, { competencia: 'asc' }] });
  }

  private async estado(tenantId: string) {
    const e = await this.prisma.biEstado.findUnique({ where: { tenantId } });
    return e && Object.keys(e.dados as object).length ? (e.dados as unknown as Estado) : null;
  }

  private parametros(tenantId: string) {
    return this.prisma.parametros.findUniqueOrThrow({ where: { tenantId } });
  }

  private indicadores(m: FatoCentroMes) {
    return indicadoresCentro({
      centroId: m.centroId,
      competencia: m.competencia,
      horasDisponiveis: tt(m.horasDisponiveis),
      horasApontadas: tt(m.horasApontadas),
      custoMes: tt(m.custoMes),
      custoHoraTabelado: tt(m.custoHoraTabelado),
      custoManutencao: tt(m.custoManutencao)
    });
  }
}

function agrupar<T>(itens: T[], chave: (x: T) => string): [string, T[]][] {
  const m = new Map<string, T[]>();
  for (const i of itens) m.set(chave(i), [...(m.get(chave(i)) ?? []), i]);
  return [...m.entries()];
}

const desvioDe = (os: FatoOperacao[]) => desvio(soma(os.map((o) => D(o.horasReais))).toFixed(6), soma(os.map((o) => D(o.horasOrcadas))).toFixed(6));

/** Sugere novo tempo padrão quando a média real das últimas 5 execuções desvia mais de 15% do padrão. */
export function recalibracoes(ops: FatoOperacao[]) {
  return agrupar(ops, (o) => `${o.chave}|${o.centroId}`)
    .map(([chave, os]) => {
      const ult = os.slice(-5);
      const orcado = soma(ult.map((o) => D(o.horasOrcadas)));
      const real = soma(ult.map((o) => D(o.horasReais)));
      const d = orcado.gt(0) ? real.div(orcado).minus(1) : null;
      const tempoPadrao = orcado.div(ult.length);
      return {
        chave,
        operacao: ult[ult.length - 1].operacao,
        centro: { id: ult[0].centroId, nome: ult[0].centroNome },
        execucoes: ult.length,
        tempoPadrao: tempoPadrao.toFixed(2),
        mediaReal: real.div(ult.length).toFixed(2),
        desvio: d === null ? null : txt(d),
        sugestao: d === null ? null : tempoPadrao.times(d.plus(1)).toFixed(2)
      };
    })
    .filter((r) => r.execucoes >= 3 && r.desvio !== null && dec(r.desvio).abs().gt(RECALIBRAR))
    .sort((a, b) => dec(b.desvio!).abs().comparedTo(dec(a.desvio!).abs()));
}

function saidaFato(x: FatoOS) {
  return {
    osId: x.osId,
    numero: x.numero,
    competencia: x.competencia,
    concluidaEm: x.concluidaEm.toISOString(),
    entregueEm: x.entregueEm?.toISOString() ?? null,
    prazo: textoData(x.prazo),
    status: x.status,
    clienteId: x.clienteId,
    clienteNome: x.clienteNome,
    segmento: x.segmento,
    orcamentistaId: x.orcamentistaId,
    orcamentistaNome: x.orcamentistaNome,
    centroId: x.centroId,
    centroNome: x.centroNome,
    tabelaVersao: x.tabelaVersao,
    preco: tt(x.preco),
    impostos: tt(x.impostos),
    comissao: tt(x.comissao),
    custoOrcado: tt(x.custoOrcado),
    custoReal: tt(x.custoReal),
    custoRealVigente: tt(x.custoRealVigente),
    horasOrcadas: tt(x.horasOrcadas),
    horasReais: tt(x.horasReais),
    materialOrcado: tt(x.materialOrcado),
    materialReal: tt(x.materialReal),
    margemOrcada: n(x.margemOrcada),
    margemReal: n(x.margemReal),
    margemRealVigente: n(x.margemRealVigente),
    noPrazo: x.noPrazo,
    naoQualidade: tt(x.naoQualidade)
  };
}
