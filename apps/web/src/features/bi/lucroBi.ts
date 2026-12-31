/** "Essa OS deu lucro?": leitura pura do fato da OS (orçado × real × vigente) e a frase de resposta. */
import { brl, pct } from '../../lib/format';
import { nn } from './comumBi';
import type { FatoOSDetalhe, RespostaLucroOS } from './tiposAbas';

export interface Lucro {
  numero: string | null;
  tabelaVersao: string | null;
  preco: number | null;
  custo: { orcado: number | null; real: number | null; vigente: number | null };
  margem: { orcado: number | null; real: number | null; vigente: number | null };
  horas: { orcado: number | null; real: number | null };
  material: { orcado: number | null; real: number | null };
  noPrazo: boolean | null;
  naoQualidade: number | null;
}

/** Aceita o fato direto ou em { fato }; null quando não há nada para mostrar. */
export function lerFato(r: RespostaLucroOS | null | undefined): Lucro | null {
  const f: FatoOSDetalhe | null | undefined = r?.fato ?? r;
  if (!f || typeof f !== 'object') return null;
  const preco = nn(f.preco);
  const l: Lucro = {
    numero: f.numero ?? null,
    tabelaVersao: f.tabelaVersao ?? null,
    preco,
    custo: { orcado: nn(f.custoOrcado), real: nn(f.custoReal), vigente: nn(f.custoRealVigente) },
    margem: { orcado: nn(f.margemOrcada), real: nn(f.margemReal), vigente: nn(f.margemRealVigente) },
    horas: { orcado: nn(f.horasOrcadas), real: nn(f.horasReais) },
    material: { orcado: nn(f.materialOrcado), real: nn(f.materialReal) },
    noPrazo: typeof f.noPrazo === 'boolean' ? f.noPrazo : null,
    naoQualidade: nn(f.naoQualidade)
  };
  const algum = [preco, l.custo.real, l.margem.real, l.horas.real].some((v) => v !== null);
  return algum ? l : null;
}

const desvioRel = (real: number | null, orcado: number | null) => (real === null || orcado === null || orcado === 0 ? null : real / orcado - 1);

export interface Resposta { tom: 'ok' | 'warn' | 'bad' | 'neutral'; frase: string; detalhes: string[] }

/**
 * Resposta em uma frase: "Deu lucro: margem real de 11,3%, abaixo dos 16,5% orçados."
 * Os detalhes apontam a causa (horas, material) e o efeito da Tabela vigente.
 */
export function responderLucro(l: Lucro): Resposta {
  const { real: mr, orcado: mo, vigente: mv } = l.margem;
  const detalhes: string[] = [];
  const dh = desvioRel(l.horas.real, l.horas.orcado);
  const dm = desvioRel(l.material.real, l.material.orcado);
  if (dh !== null && Math.abs(dh) >= 0.05) detalhes.push(dh > 0 ? `As horas passaram ${pct(dh, 0)} do orçado.` : `As horas ficaram ${pct(-dh, 0)} abaixo do orçado.`);
  if (dm !== null && Math.abs(dm) >= 0.05) detalhes.push(dm > 0 ? `O material custou ${pct(dm, 0)} a mais que o orçado.` : `O material saiu ${pct(-dm, 0)} mais barato que o orçado.`);
  if (mv !== null && mr !== null && Math.abs(mv - mr) >= 0.001) detalhes.push(`Com a Tabela de Custos vigente, a margem real seria de ${pct(mv)}.`);
  if (l.noPrazo === false) detalhes.push('A entrega passou do prazo.');
  if (l.naoQualidade !== null && l.naoQualidade > 0) detalhes.push(`Retrabalho e garantia custaram ${brl(l.naoQualidade)}.`);

  if (mr === null) return { tom: 'neutral', frase: 'Ainda não dá para dizer: falta o preço ou o custo real dessa OS.', detalhes };
  const lucro = l.preco !== null ? mr * l.preco : null;
  const comp = mo === null ? '' : Math.abs(mr - mo) < 0.0005 ? `, igual aos ${pct(mo)} orçados` : mr > mo ? `, acima dos ${pct(mo)} orçados` : `, abaixo dos ${pct(mo)} orçados`;
  if (mr < -0.0005) return { tom: 'bad', frase: `Não deu lucro: margem real de ${pct(mr)}${comp}.${lucro !== null ? ` Prejuízo de ${brl(-lucro)}.` : ''}`, detalhes };
  if (Math.abs(mr) <= 0.0005) return { tom: 'warn', frase: `Empatou: a OS pagou os custos, mas não sobrou margem${mo !== null ? ` (orçado: ${pct(mo)})` : ''}.`, detalhes };
  const tom = mo !== null && mr < mo - 0.0005 ? 'warn' : 'ok';
  return { tom, frase: `Deu lucro: margem real de ${pct(mr)}${comp}.${lucro !== null ? ` Sobraram ${brl(lucro)}.` : ''}`, detalhes };
}
