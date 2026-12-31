/** Tipos do contrato do BI (docs/API.md, fase 1i). Números chegam como texto decimal; frações de 0 a 1. */
export type Num = string | number;

export interface RespostaBI { atualizadoEm?: string | null; mascarado?: boolean }

export interface GrupoBI {
  chave: string; quantidade: number; receita: string; custoReal: string; margemReal: string | null; margemOrcada: string | null;
  desvioMargem: string | null; desvioHoras: string | null; desvioMaterial: string | null; erroMedioMargem: string | null;
  pontualidade: string | null; naoQualidade: string; nome?: string; rotulo?: string;
}

export interface AlertaGestao { codigo: string; chave?: string; mensagem: string; tipo?: string; link?: string }

export interface Gestao extends RespostaBI {
  margemRealMes: string | null;
  margemRealSerie: { competencia: string; margem: string | null; receita: string }[];
  margemAlvo?: string; margemMinima?: string;
  dre: { receitaBruta?: Num; deducoes?: Num; receitaLiquida?: Num; custosDiretos?: Num; margemContribuicao?: Num; custosFixos?: Num; resultado?: Num; linhas?: { rotulo: string; valor: Num; total?: boolean }[]; [k: string]: unknown };
  pontoEquilibrio: Num | null; receitaMes?: Num | null; horasParaEquilibrio: Num | null; horasVendidas: Num | null;
  ocupacao: { centro: string | { id: string; nome: string }; ocupacao: string | null }[];
  caixa: { saldo: Num; caixa30: Num; caixa60: Num; caixa90: Num };
  alertas: AlertaGestao[];
}

/** Centro como a API manda: só o nome, ou o objeto. */
export type CentroRef = string | { id?: string; nome?: string; codigo?: string } | null | undefined;

/** Item (estoque) como a API manda: só o nome, ou o objeto. */
export type ItemRef = string | { id?: string; nome?: string; descricao?: string; codigo?: string } | null | undefined;

/** ResultadoDRE do motor (calcularDRE), aceito também com os nomes alternativos de Gestao.dre. */
export interface DREBI {
  receitaBruta?: Num; custosVariaveis?: Num; margemContribuicao?: Num; custoFixo?: Num; resultado?: Num;
  deducoes?: Num; receitaLiquida?: Num; custosDiretos?: Num; custosFixos?: Num;
  linhas?: { chave?: string; rotulo: string; valor: Num; total?: boolean; nivel?: number }[];
  [k: string]: unknown;
}

/** Ponto da série de um centro (indicadoresCentro do motor). */
export interface IndicadorCentroBI {
  competencia: string; ocupacao?: Num | null; custoHoraEfetivo?: Num | null; custoHoraTabelado?: Num | null;
  desvioCustoHora?: Num | null; manutencaoPorHora?: Num | null;
}

export interface CentroCustosBI {
  centro: CentroRef; centroId?: string;
  /** R$/h por componente (ComposicaoCentro), null quando mascarado. */
  composicaoHora: Partial<Record<'maoDeObra' | 'manutencao' | 'insumos' | 'depreciacao' | 'energia' | 'outros' | 'rateio', Num | null>> | null;
  serie: IndicadorCentroBI[];
  desvioCustoHora: Num | null;
}

export interface ItemABCBI { id?: string; item?: ItemRef; nome?: string; valor: Num; participacao: Num; acumulado?: Num; classe: 'A' | 'B' | 'C' | string }
export interface GiroBI { item: ItemRef; giro: Num | null; diasParado: Num | null }

export interface Custos extends RespostaBI {
  centros: CentroCustosBI[];
  variacaoVersoes: { competencia: string; versao: number | string; centro: CentroRef; cheioHora: Num | null; variacao: Num | null }[];
  abc: ItemABCBI[];
  giro: GiroBI[];
}

export interface IndicadorRelatorio {
  chave?: string; codigo?: string; nome?: string; rotulo?: string; indicador?: string;
  valor: Num | null; anterior?: Num | null; variacao?: Num | null;
  /** 'brl' | 'pct' | 'horas' | 'num' | 'dias' (ou unidade: 'R$', '%', 'h'). */
  formato?: string; unidade?: string;
  situacao?: string | null; mascarado?: boolean;
}

export interface RecalibracaoBI { operacao: string; centro?: CentroRef; tempoPadrao: Num; mediaReal: Num; sugestao: Num }

export interface RelatorioMensalBI extends RespostaBI {
  competencia: string;
  empresa?: string | { nome?: string };
  indicadores: IndicadorRelatorio[];
  recalibracoesPendentes: number | RecalibracaoBI[] | null;
  texto: string | string[] | null;
}
