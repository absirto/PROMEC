import { beforeEach, describe, expect, it } from 'vitest';
import { alternar, atalhosCelular, gravarAbertos, grupoDaRota, gruposVisiveis, itemDaRota, lerAbertos } from './menu';

const tudo = () => true;
const so = (...chaves: string[]) => (c: string) => chaves.includes(c);

describe('menu', () => {
  beforeEach(() => window.localStorage.clear());

  it('mostra os dez grupos, na ordem, para quem pode tudo', () => {
    expect(gruposVisiveis(tudo).map((g) => g.id)).toEqual(['principal', 'comercial', 'operacao', 'custos', 'suprimentos', 'financeiro', 'ativos', 'cadastros', 'indicadores', 'configuracoes']);
  });

  it('deixa sempre à vista só Principal, Comercial e Operação', () => {
    expect(gruposVisiveis(tudo).filter((g) => g.fixo).map((g) => g.titulo)).toEqual(['Principal', 'Comercial', 'Operação']);
  });

  it('só tem item que leva a uma tela', () => {
    const itens = gruposVisiveis(tudo).flatMap((g) => g.itens);
    expect(itens).toHaveLength(31);
    for (const i of itens) expect(i.to.startsWith('/')).toBe(true);
  });

  it('some com o grupo quando o perfil não pode abrir nenhum item dele', () => {
    expect(gruposVisiveis(so('painel.visualizar', 'os.visualizar')).map((g) => g.id)).toEqual(['principal', 'operacao']);
  });

  it('aceita qualquer uma das permissões separadas por barra', () => {
    expect(gruposVisiveis(so('estoque.visualizar')).flatMap((g) => g.itens.map((i) => i.rotulo))).toEqual(['Estoque', 'Itens']);
  });

  it('acha o item e o grupo de uma rota, preferindo o endereço mais específico', () => {
    expect(itemDaRota('/orcamentos/abc')?.to).toBe('/orcamentos');
    expect(itemDaRota('/bi/relatorio')?.to).toBe('/bi/relatorio');
    expect(itemDaRota('/bi')?.to).toBe('/bi');
    expect(grupoDaRota('/financeiro/dre')).toBe('financeiro');
    expect(grupoDaRota('/')).toBe('principal');
    expect(grupoDaRota('/trocar-senha')).toBeNull();
  });

  it('abre e fecha um grupo', () => {
    expect(alternar([], 'custos')).toEqual(['custos']);
    expect(alternar(['custos', 'financeiro'], 'custos')).toEqual(['financeiro']);
  });

  it('lembra os grupos abertos e ignora lixo guardado', () => {
    gravarAbertos(['custos']);
    expect(lerAbertos()).toEqual(['custos']);
    window.localStorage.setItem('promec.menu.abertos', '{quebrado');
    expect(lerAbertos()).toEqual([]);
  });

  it('monta os atalhos do celular com o que o perfil pode abrir', () => {
    expect(atalhosCelular(tudo).map((i) => i.curto ?? i.rotulo)).toEqual(['Painel', 'Orçamentos', 'Ordens', 'Operador']);
    expect(atalhosCelular(so('os.visualizar', 'operador.visualizar')).map((i) => i.to)).toEqual(['/ordens-servico', '/operador']);
  });
});
