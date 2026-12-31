// Resume as medidas que a fumaça deixa em test-results/telas: erros, rolagem lateral, texto cortado e alvos pequenos.
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const raiz = resolve(import.meta.dirname, '..', process.env.TELA_SAIDA ?? 'test-results', 'telas');
const detalhe = process.argv.includes('--alvos');
for (const projeto of readdirSync(raiz)) {
  let alvos = 0;
  const linhas = [];
  for (const arq of readdirSync(resolve(raiz, projeto)).filter((a) => a.endsWith('.json'))) {
    const m = JSON.parse(readFileSync(resolve(raiz, projeto, arq), 'utf8'));
    alvos += m.alvosPequenos.length;
    const p = [];
    if (m.erros.length) p.push(`erros: ${m.erros.map((e) => e.slice(0, 160)).join(' | ')}`);
    if (m.larguraConteudo > m.larguraJanela + 1) p.push(`rola para o lado: ${m.larguraConteudo} > ${m.larguraJanela}`);
    if (m.cortes.length) p.push(`cortes: ${m.cortes.slice(0, 4).join(' | ')}`);
    if (detalhe && m.alvosPequenos.length) p.push(`alvos (${m.alvosPequenos.length}): ${m.alvosPequenos.slice(0, 6).join(' | ')}`);
    if (p.length) linhas.push(`  ${arq.replace('.json', '')}: ${p.join('\n      ')}`);
  }
  console.log(`${projeto}: ${linhas.length} telas com achados, ${alvos} alvos abaixo de 44 px`);
  for (const l of linhas) console.log(l);
}
