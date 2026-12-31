import type { CriterioRateio, TipoCentro } from '@promec/motor';
import type { Categoria, Segmento, Vinculo } from './types';

export const TIPO_CENTRO: Record<TipoCentro, string> = {
  maquina: 'Máquina',
  automatica: 'Máquina automática',
  box: 'Box / elevador',
  bancada: 'Bancada',
  celulaSolda: 'Célula de solda',
  movel: 'Equipamento móvel',
  maoDeObra: 'Mão de obra pura',
  externa: 'Serviço externo'
};

export const CRITERIO: Record<CriterioRateio, string> = {
  horas: 'por horas reais',
  valorAtivo: 'por valor do ativo',
  area: 'por área ocupada',
  faturamento: 'por faturamento',
  manual: 'por pesos manuais'
};

export const CATEGORIA: Record<Categoria, string> = {
  aluguel: 'Aluguel',
  luz: 'Luz',
  agua: 'Água',
  telefone: 'Telefone e internet',
  alarme: 'Alarme e segurança',
  contabilidade: 'Contabilidade',
  pessoalAdm: 'Pessoal administrativo',
  pessoalComercial: 'Pessoal comercial',
  proLabore: 'Pró-labore',
  seguros: 'Seguros',
  sistemas: 'Sistemas',
  tarifas: 'Tarifas',
  taxasBancarias: 'Taxas bancárias',
  treinamentos: 'Treinamentos',
  outros: 'Outros'
};

export const VINCULO: Record<Vinculo, string> = { CLT: 'CLT', PJ: 'PJ', HORISTA: 'Horista', SOCIO: 'Sócio' };
export const SEGMENTO: Record<Segmento, string> = { OFICINA: 'Oficina', USINAGEM: 'Usinagem', CALDEIRARIA: 'Caldeiraria' };

export const corTipoCentro: Record<TipoCentro, string> = {
  maquina: 'var(--pm-chart-1)',
  automatica: 'var(--pm-chart-3)',
  box: 'var(--pm-chart-4)',
  bancada: 'var(--pm-chart-5)',
  celulaSolda: 'var(--pm-primary)',
  movel: 'var(--pm-chart-6)',
  maoDeObra: 'var(--pm-chart-9)',
  externa: 'var(--pm-chart-10)'
};
