import { expect, test } from '@playwright/test';
import { lerDados, SEM_SESSAO } from './telas';

/**
 * Fluxos de ponta a ponta: os caminhos que uma oficina faz todo dia. Alteram dados da empresa de teste,
 * por isso rodam só no computador e um de cada vez.
 */
test.describe.configure({ mode: 'serial' });
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== 'desktop', 'os fluxos rodam em 1440 px');
});

test.describe('entrar', () => {
  test.use({ storageState: SEM_SESSAO });

  test('quem erra a senha é avisado; quem acerta cai no painel', async ({ page }) => {
    const { email, senha } = lerDados();
    await page.goto('/');
    await expect(page, 'sem sessão, o ProMEC leva para a entrada').toHaveURL(/\/login$/);

    await page.getByLabel('E-mail').fill(email);
    await page.locator('input[type="password"]').fill('senha-errada-de-teste');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.getByRole('alert')).toContainText('não conferem');

    await page.locator('input[type="password"]').fill(senha);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Bom dia|Boa tarde|Boa noite/);
    await expect(page.getByText('Em aberto', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Precisa de você' })).toBeVisible();
  });
});

test.describe('comercial', () => {
  test('orça uma peça, envia, registra a aprovação e gera a OS', async ({ page }) => {
    const peca = `Pino do fluxo ${Date.now()}`;
    await page.goto('/orcamentos/novo');
    await expect(page.getByRole('heading', { level: 1, name: 'Novo orçamento' })).toBeVisible();

    await page.getByRole('combobox', { name: 'Cliente' }).selectOption({ label: 'Metalúrgica Vale' });
    await page.getByLabel('Peça ou serviço').fill(peca);

    const material = page.getByRole('region', { name: 'Material', exact: true });
    await material.getByRole('textbox', { name: 'Descrição' }).fill('Barra de aço 1045');
    await material.getByRole('textbox', { name: /^Custo unitário/ }).fill('50');

    const operacoes = page.getByRole('region', { name: /^Operações na máquina/ });
    await operacoes.getByRole('textbox', { name: 'Descrição' }).fill('Tornear');
    const maquina = operacoes.getByRole('combobox', { name: 'Máquina' });
    await maquina.selectOption((await maquina.locator('option', { hasText: 'Torno CNC de entrada' }).getAttribute('value'))!);
    await operacoes.getByRole('textbox', { name: /^Ciclo por peça/ }).fill('1');

    // O preço aparece enquanto a pessoa digita: material + 1 h de torno, com a margem alvo acima do mínimo.
    const preco = page.getByRole('complementary', { name: 'Como chegamos nesse preço' });
    await expect(preco).not.toContainText('Preço do lote R$ 0,00');
    await expect(preco.getByRole('meter')).toHaveAccessibleName(/Margem efetiva 20,0%/);

    await preco.getByRole('button', { name: 'Salvar rascunho' }).click();
    await expect(page).toHaveURL(/\/orcamentos\/(?!novo)[^/]+$/);
    await expect(page.getByText(/^Rascunho ORC-\d{4}-\d{5} guardado/)).toBeVisible();

    await page.getByRole('button', { name: 'Enviar para Metalúrgica Vale' }).click();
    await expect(page.getByText(/^Pronto! O orçamento foi para Metalúrgica Vale/)).toBeVisible();

    await page.getByRole('button', { name: 'Cliente aprovou' }).click();
    await expect(page.getByText('Aprovado! Agora é com a produção.')).toBeVisible();

    await page.getByRole('button', { name: 'Converter em OS' }).click();
    await expect(page).toHaveURL(/\/ordens-servico\/[^/]+$/);
    await expect(page.getByText(/^OS-\d{4}-\d{5} criada e na fila/)).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(peca);
  });
});

test.describe('chão de fábrica', () => {
  test('o operador para o serviço, vê o tempo registrado e volta a produzir', async ({ page }) => {
    await page.goto('/operador');
    await expect(page.getByRole('heading', { level: 1, name: 'Quem está na máquina?' })).toBeVisible();
    await page.getByRole('button', { name: /Ricardo Lima/ }).click();
    await expect(page.getByRole('heading', { name: 'Sua fila' })).toBeVisible();

    // A carga de teste deixa uma operação do Ricardo rodando. Se uma rodada anterior parou no meio, recomeça daqui.
    const relogio = page.getByRole('timer');
    const fila = page.getByRole('region', { name: 'Sua fila' });
    await expect(fila.getByRole('button').first()).toBeVisible();
    if (!(await relogio.isVisible())) {
      await fila.getByRole('button', { name: /Bucha de latão/ }).click();
      await page.getByRole('button', { name: 'Iniciar produção' }).click();
    }
    await expect(relogio, 'o relógio da operação aparece').toBeVisible();
    await expect(fila.getByRole('button', { name: /rodando/ })).toHaveAttribute('aria-pressed', 'true');

    // Conta uma peça boa e para sem encerrar a operação.
    await page.getByRole('button', { name: 'Mais uma: peças boas' }).click();
    await page.getByRole('button', { name: 'Parar', exact: true }).click();
    await expect(page.getByText('Como fica?')).toBeVisible();
    await page.getByRole('button', { name: 'Só parar por agora' }).click();
    await expect(page.getByText('Parado. O tempo ficou registrado.')).toBeVisible();
    await expect(relogio).toBeHidden();
    await expect(fila.getByRole('button', { name: /rodando/ })).toHaveCount(0);

    // Volta a produzir: o relógio recomeça e a fila marca a operação de novo.
    await page.getByRole('button', { name: 'Iniciar produção' }).click();
    await expect(relogio).toBeVisible();
    await expect(fila.getByRole('button', { name: /rodando/ })).toHaveCount(1);
  });
});

test.describe('financeiro', () => {
  test('lança um título a receber, dá baixa e vê o título quitado', async ({ page }) => {
    const descricao = `Fluxo de teste ${Date.now()}`;
    await page.goto('/financeiro/receber');
    await expect(page.getByRole('heading', { level: 1, name: 'Contas a receber' })).toBeVisible();

    // Lança um título novo, para o fluxo não depender dos que a carga de teste deixou em aberto.
    await page.getByRole('button', { name: 'Novo lançamento' }).click();
    const novo = page.getByRole('dialog', { name: 'Novo título a receber' });
    await novo.getByRole('combobox', { name: 'Cliente' }).selectOption({ label: 'Metalúrgica Vale' });
    await novo.getByLabel('Descrição').fill(descricao);
    const centro = novo.getByRole('combobox', { name: 'Centro de custo' });
    await centro.selectOption((await centro.locator('option', { hasText: 'Receita de serviços' }).getAttribute('value'))!);
    await novo.getByLabel('Valor total').fill('123,45');
    await novo.getByRole('button', { name: 'Lançar' }).click();
    await expect(page.getByText('Lançado.', { exact: true })).toBeVisible();

    // Abre o título e recebe o valor inteiro.
    await page.getByRole('button', { name: new RegExp(descricao) }).click();
    await page.getByRole('button', { name: 'Receber', exact: true }).click();
    const baixa = page.getByRole('dialog', { name: /^Receber CR-/ });
    await baixa.getByRole('combobox', { name: 'Conta de entrada' }).selectOption({ index: 1 });
    await baixa.getByRole('button', { name: /^Confirmar R\$\s?123,45$/ }).click();
    await expect(page.getByText('Recebido! O título está quitado.')).toBeVisible();

    // O título sai dos abertos e aparece entre os recebidos, sem saldo.
    await page.keyboard.press('Escape');
    const situacao = page.getByRole('group', { name: 'Situação' });
    await situacao.getByRole('button', { name: 'Recebidos' }).click();
    const linha = page.getByRole('row', { name: new RegExp(descricao) });
    await expect(linha).toContainText('Pago');
    await expect(linha).toContainText(/R\$\s?0,00/);
  });
});
