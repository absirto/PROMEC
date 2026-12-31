/**
 * Tipos das abas Orçamentos, Produção e Comercial e do detalhe "Essa OS deu lucro?" (docs/API.md, fase 1i).
 * A API ainda não existe: os tipos são tolerantes (texto ou número; centro, vendedor e cliente como texto ou { id, nome }).
 */
import type { GrupoBI, Num, RespostaBI } from './tipos';

export type Ref = string | { id?: string | null; nome?: string | null; numero?: string | null } | null | undefined;
type N = Num | null | undefined;

export interface CurvaAprendizado { pontos?: { data: string; razao: N }[]; tendencia?: N; mediaRecente?: N }

export interface Orcamentos extends RespostaBI {
  porOrcamentista?: GrupoBI[];
  porCentro?: { centro: Ref; centroNome?: string; desvioHoras: N; operacoes?: N }[];
  porOperacao?: { operacao: string; chave?: string; centro?: Ref; centroNome?: string; execucoes?: N; desvioHoras: N; curva?: CurvaAprendizado | null }[];
  piores?: PiorOS[];
  recalibracoes?: { operacao: string; centro?: Ref; centroNome?: string; tempoPadrao: N; mediaReal: N; sugestao: N; execucoes?: N }[];
}

/** "OS com maior desvio de margem": linha do FatoOS ou um resumo dela. */
export interface PiorOS {
  osId?: string; id?: string; numero?: string;
  cliente?: Ref; clienteNome?: string;
  margemOrcada?: N; margemReal?: N; desvioMargem?: N; preco?: N;
}

export type ContagemStatus = Record<string, N> | { status: string; quantidade?: N; total?: N }[];
export interface ItemRetrabalho {
  centro?: Ref; centroNome?: string; operador?: Ref; operadorNome?: string; chave?: string; nome?: string;
  horas?: N; retrabalhoHoras?: N; taxa?: N; percentual?: N; quantidade?: N; ocorrencias?: N; operacoes?: N; custo?: N;
}

export interface Producao extends RespostaBI {
  osPorStatus?: ContagemStatus;
  atrasadas?: N | unknown[];
  pontualidade?: N;
  paradasPorMotivo?: { motivo: string | null; horas: N; ocorrencias: N }[];
  retrabalhoPorCentro?: ItemRetrabalho[];
  retrabalhoPorOperador?: ItemRetrabalho[];
  naoQualidadeSerie?: { competencia: string; valor?: N; custo?: N; naoQualidade?: N; receita?: N; percentual?: N }[];
}

export type Funil = Record<string, N> | { etapa?: string; rotulo?: string; chave?: string; quantidade?: N; valor?: N }[];
export interface ConversaoLinha { faixa?: string; vendedor?: Ref; vendedorNome?: string; enviados?: N; aprovados?: N; conversao?: N; valor?: N }

export interface Comercial extends RespostaBI {
  funil?: Funil;
  conversaoPorFaixa?: ConversaoLinha[];
  conversaoPorVendedor?: ConversaoLinha[];
  motivosPerda?: { motivo: string | null; quantidade?: N; valor?: N }[];
  rentabilidadeClientes?: GrupoBI[];
  rentabilidadeSegmento?: GrupoBI[];
  inadimplencia?: N | { percentual?: N; taxa?: N; indice?: N; vencido?: N; aReceber?: N };
  nps?: N | { nps?: N; valor?: N; indice?: N; respostas?: N; promotores?: N; detratores?: N };
}

/** GET /bi/os/:id: o FatoOS (direto ou em { fato }). */
export interface FatoOSDetalhe {
  osId?: string; numero?: string; clienteNome?: string; tabelaVersao?: string; competencia?: string;
  preco?: N; custoOrcado?: N; custoReal?: N; custoRealVigente?: N;
  horasOrcadas?: N; horasReais?: N; materialOrcado?: N; materialReal?: N;
  margemOrcada?: N; margemReal?: N; margemRealVigente?: N;
  noPrazo?: boolean | null; naoQualidade?: N; atualizadoEm?: string | null;
}
export type RespostaLucroOS = FatoOSDetalhe & { fato?: FatoOSDetalhe | null };
