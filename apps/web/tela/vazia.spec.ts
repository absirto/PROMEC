import { expect, test, type Locator, type Page } from '@playwright/test';
import { GRUPOS } from '../src/layout/menu';
import { abrir, type Abertura } from './apoio';

/**
 * Empresa recém-cadastrada e vazia (só os perfis padrão, os parâmetros e o administrador): o painel, cada item do
 * menu, cada aba e as telas de cadastro novo abrem sem erro no console, sem resposta de erro da API e sem a tela de
 * erro do aplicativo, e dizem o que falta cadastrar. A empresa e a sessão vêm do vazia.setup.ts.
 */
type Texto = string | RegExp;

interface Tela {
  /** Título (h1) da tela. */
  titulo: Texto;
  /** O que a tela mostra sem nenhum dado. Texto entre aspas é o texto inteiro do elemento. */
  vazio?: Texto[];
  /** Todas as abas da tela, na ordem, com o que cada uma mostra vazia. */
  abas?: Record<string, Texto[]>;
  /** Avisos de erro (role="alert") que fazem parte do estado vazio. */
  alertas?: string[];
  /** Conferência própria da tela, sobre o conteúdo dela. */
  confere?: (area: Locator) => Promise<void>;
}

const SEM_TABELA = 'Ainda não há Tabela de Custos vigente';

/** Uma entrada por item do menu (src/layout/menu.ts). */
const MENU: Record<string, Tela> = {
  '/': {
    titulo: /^(Bom dia|Boa tarde|Boa noite), Helena\.$/,
    vazio: [
      'Nenhum orçamento em aberto agora. Que tal montar o próximo?',
      'sem tabela vigente',
      `${SEM_TABELA}. Publique uma para os orçamentos terem custo-hora.`,
      'Nenhuma máquina com custo ainda',
      `${SEM_TABELA}. Monte o rascunho do mês.`
    ]
  },
  '/orcamentos': { titulo: 'Orçamentos', vazio: ['Nenhum orçamento ainda'] },
  '/crm': {
    titulo: 'Oportunidades',
    vazio: [/^0 negócios em aberto/],
    abas: { Funil: ['Funil vazio por enquanto'], Tabela: ['Funil vazio por enquanto'], 'Minha agenda': ['Agenda limpa'], Indicadores: ['Sem decisões no período.', 'Nenhuma perda registrada no período.'] }
  },
  '/clientes': { titulo: /^Clientes/, vazio: ['Nenhum cliente por aqui'] },
  '/ordens-servico': { titulo: 'Ordens de Serviço', vazio: ['Nenhuma OS por aqui'] },
  '/operador': { titulo: 'Quem está na máquina?', vazio: ['Ninguém cadastrado ainda. Peça ao líder para cadastrar a equipe.'] },
  '/planejamento': { titulo: 'Quem faz o quê, e quando', vazio: ['Nenhum centro de trabalho ainda', 'Nada na fila', 'Nenhuma parada marcada.'] },
  '/agenda': { titulo: 'Agenda da oficina', vazio: ['Nenhum box cadastrado'] },
  '/qualidade': {
    titulo: 'Nada sai sem conferir',
    abas: {
      'Não conformidades': ['Nenhuma não conformidade'],
      'Planos de inspeção': ['Nenhum plano ainda'],
      Rastreabilidade: ['Escolha um lote para ver a cadeia completa.'],
      Garantias: ['Nenhuma garantia registrada']
    }
  },
  '/tabelas-custos': { titulo: 'Tabela de Custos', vazio: ['Nenhuma versão por aqui ainda'] },
  '/custo-fixo': { titulo: 'Custo fixo', vazio: [/^Nada lançado em \S+$/] },
  '/estoque': {
    titulo: 'Estoque',
    vazio: ['Tudo acima do mínimo. Cada saída ao custo médio, cada lote com o seu certificado.'],
    abas: {
      Saldos: ['Nada com esse filtro'],
      Movimentos: ['Nenhum movimento com esse filtro.'],
      Lotes: ['Nenhum lote ainda. Itens rastreáveis ganham lote no recebimento.'],
      'Curva ABC': ['Sem consumo no período.'],
      'Consumo por centro': ['Nenhuma saída para centro neste mês.'],
      Inventário: ['Conte o que tem na prateleira. As diferenças viram ajustes, com auditoria.']
    }
  },
  '/compras': {
    titulo: 'Compras',
    abas: {
      Requisições: ['Nenhuma requisição aberta', 'Ainda não há fornecedores cadastrados. Cadastre pelo menos um para poder cotar.'],
      Cotações: ['Nenhuma cotação em andamento'],
      Pedidos: ['Nenhum pedido ainda']
    }
  },
  '/financeiro/receber': { titulo: 'Contas a receber', vazio: ['Nada por aqui com esse filtro'] },
  '/financeiro/pagar': { titulo: 'Contas a pagar', vazio: ['Nada por aqui com esse filtro'] },
  '/financeiro/fluxo': {
    titulo: 'Fluxo de caixa',
    vazio: ['Saldo nas contas hoje', 'somando bancos e caixa da oficina', 'Realizado e previsto'],
    // Sem nenhum valor, o eixo do gráfico mostra só a linha do zero.
    confere: async (area) => expect(await area.locator('svg[role="img"] text[text-anchor="end"]').allTextContents(), 'marcas do eixo do gráfico').toEqual(['0'])
  },
  '/financeiro/comissoes': { titulo: 'Comissões', vazio: [/^Nenhuma comissão em \S+$/] },
  '/financeiro/dre': { titulo: 'DRE gerencial', vazio: ['sem receita no mês', /^Nada apurado em \S+$/] },
  '/financeiro/recorrencias': { titulo: 'Recorrências', vazio: ['Nenhuma recorrência ainda'] },
  '/financeiro/contas': { titulo: 'Contas e centros de custo', abas: { 'Contas bancárias': ['Nenhuma conta cadastrada'], 'Centros de custo': ['Nenhum centro de custo'] } },
  '/centros-trabalho': { titulo: 'Centros de trabalho', vazio: ['Nenhum centro de trabalho'] },
  '/manutencao': {
    titulo: 'Máquina boa é máquina cuidada',
    abas: { Planos: ['Nenhum plano preventivo'], Ordens: ['Nenhuma ordem de manutenção'], Indicadores: ['Sem centros para medir'], 'Proposta ao Motor de Custos': ['Nada para propor'] }
  },
  '/rh': {
    titulo: 'Quem está na fábrica',
    abas: {
      Ausências: ['Ninguém cadastrado ainda'],
      Habilitações: ['Matriz vazia', 'Tudo em dia. Nenhuma habilitação vence nos próximos 30 dias.'],
      Disponibilidade: ['Nenhum colaborador ativo.', 'Nenhum centro ativo.'],
      Produtividade: ['Nenhum centro ativo.', 'Nenhum colaborador ativo.']
    }
  },
  '/colaboradores': { titulo: 'Funcionários', vazio: ['Ninguém cadastrado ainda'] },
  '/fornecedores': { titulo: 'Fornecedores', vazio: ['Nenhum fornecedor'] },
  '/itens': { titulo: 'Itens', vazio: ['Nenhum item cadastrado'] },
  '/bi': {
    titulo: 'Os números da fábrica, sem planilha',
    abas: {
      Gestão: [/^Ainda não há OS concluídas em \S+ para medir a margem real\.$/, 'Nenhum centro com horas disponíveis no mês.'],
      Orçamentos: ['Nada para comparar ainda'],
      Produção: ['Nenhuma OS cadastrada.', 'Nenhuma pausa registrada no período.'],
      Comercial: ['Nenhum orçamento recusado no período.', 'Sem orçamentos decididos no período.'],
      Custos: ['Ainda não há custos para mostrar']
    }
  },
  '/bi/relatorio': { titulo: /^Relatório de \S+ de \d{4}$/, vazio: [/Nenhuma OS foi concluída no mês\./] },
  '/configuracoes/usuarios': { titulo: 'Usuários e perfis', abas: { Usuários: [/@tela-vazia\.test$/, 'Mostrando 1 de 1'], Perfis: ['Administrador', 'Recepção'] } },
  '/configuracoes/auditoria': { titulo: 'Histórico de alterações', vazio: ['Nenhuma alteração registrada ainda'] },
  '/configuracoes/parametros': { titulo: 'Empresa e parâmetros', vazio: ['Encargos por vínculo', /^Padrão do ProMEC: CLT e horista 64%/] }
};

/** Telas fora do menu que o administrador abre no primeiro dia, pelos botões das telas vazias. */
const CADASTROS: Record<string, Tela> = {
  '/orcamentos/novo': {
    titulo: 'Novo orçamento',
    vazio: ['Escolha o cliente, coloque o material e as operações. O preço aparece enquanto você digita.'],
    alertas: [`${SEM_TABELA} Sem ela não dá para saber quanto custa a hora das máquinas. Publique a tabela do mês e volte aqui.`]
  },
  '/ordens-servico/nova': { titulo: 'Serviço rápido', vazio: ['Sem Tabela de Custos vigente, as horas entram sem custo.'] },
  '/clientes/novo': { titulo: 'Novo cliente' },
  '/centros-trabalho/novo': { titulo: 'Novo centro de trabalho' },
  '/colaboradores/novo': { titulo: 'Novo funcionário' },
  '/itens/novo': { titulo: 'Novo item' },
  '/fornecedores/novo': { titulo: 'Novo fornecedor' },
  '/trocar-senha': { titulo: 'Trocar a senha', vazio: ['Escolha uma senha que só você saiba.'] }
};

const ITENS = GRUPOS.flatMap((g) => g.itens.map((i) => ({ grupo: g.titulo, ...i })));

/** Depois de a tela assentar: nada de tela de erro, de aviso de erro fora do esperado, de recusa da API ou de erro no console. */
async function semErro(page: Page, { erros, recusas }: Abertura, alertas: string[] = []) {
  await page.waitForLoadState('networkidle');
  await expect(page.getByText(/Não deu para carregar/), 'a tela de erro do aplicativo apareceu').toHaveCount(0);
  const avisos = (await page.getByRole('alert').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
  expect(avisos, 'avisos de erro na tela').toEqual(alertas);
  expect(recusas, 'respostas de erro da API').toEqual([]);
  expect(erros, 'erros no console').toEqual([]);
}

async function conferir(page: Page, rota: string, tela: Tela) {
  const vigia = await abrir(page, rota);
  // O conteúdo da tela, sem o menu e a barra superior. O Modo Operador não tem moldura: vale a página inteira.
  const area = page.locator('#conteudo, body').last();
  const mostra = (t: Texto) => (typeof t === 'string' ? area.getByText(t, { exact: true }) : area.getByText(t)).first();
  const titulo = page.locator('h1').first();
  await (typeof tela.titulo === 'string' ? expect(titulo).toHaveText(tela.titulo) : expect(titulo).toHaveText(tela.titulo));
  for (const t of tela.vazio ?? []) await expect(mostra(t), `estado vazio: ${t}`).toBeVisible();

  const abas = page.locator('[role="tablist"] [role="tab"]');
  const rotulos = (await abas.allInnerTexts()).map((t) => t.replace(/\s*\d+$/, '').trim());
  expect(rotulos, 'abas da tela: descreva cada uma em vazia.spec.ts').toEqual(Object.keys(tela.abas ?? {}));
  for (const [i, [aba, textos]] of Object.entries(tela.abas ?? {}).entries()) {
    await test.step(`aba ${aba}`, async () => {
      await abas.nth(i).click();
      await expect(abas.nth(i)).toHaveAttribute('aria-selected', 'true');
      for (const t of textos) await expect(mostra(t), `aba ${aba}, estado vazio: ${t}`).toBeVisible();
      await expect(page.locator('.skeleton'), `a aba ${aba} não saiu do carregando`).toHaveCount(0);
    });
  }
  await tela.confere?.(area);
  await semErro(page, vigia, tela.alertas);
}

test.describe('empresa vazia · menu', () => {
  test('o administrador vê no menu todas as áreas do ProMEC', async ({ page }) => {
    const vigia = await abrir(page, '/');
    // No celular e no tablet o menu é uma gaveta, aberta pelo "Mais" da barra inferior.
    const mais = page.getByRole('button', { name: 'Mais', exact: true });
    if (await mais.isVisible()) await mais.click();
    const menu = page.getByRole('navigation', { name: 'Navegação principal' });
    for (const g of GRUPOS.filter((x) => !x.fixo)) {
      const grupo = menu.getByRole('button', { name: g.titulo, exact: true });
      if ((await grupo.getAttribute('aria-expanded')) !== 'true') await grupo.click();
    }
    const enderecos = await menu.getByRole('link').evaluateAll((ligacoes) => ligacoes.map((a) => a.getAttribute('href')));
    expect([...enderecos].sort(), 'itens do menu do administrador').toEqual(ITENS.map((i) => i.to).sort());
    expect(Object.keys(MENU).sort(), 'cada item do menu tem o estado vazio descrito em vazia.spec.ts').toEqual(ITENS.map((i) => i.to).sort());
    await semErro(page, vigia);
  });

  for (const item of ITENS) {
    test(`${item.grupo} · ${item.rotulo} (${item.to})`, async ({ page }) => {
      const tela = MENU[item.to];
      expect(tela, `descreva em vazia.spec.ts o estado vazio de ${item.to}`).toBeTruthy();
      await conferir(page, item.to, tela!);
    });
  }
});

test.describe('empresa vazia · primeiros cadastros', () => {
  for (const [rota, tela] of Object.entries(CADASTROS)) {
    test(`${tela.titulo} (${rota})`, async ({ page }) => {
      await conferir(page, rota, tela);
    });
  }
});
