import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, request, test as preparar } from '@playwright/test';
import { vigiar } from './apoio';
import { ARQ_SESSAO_VAZIA, PASTA_SESSAO } from './telas';

/**
 * Cadastra uma empresa vazia, como o comando empresa:criar, e faz o primeiro acesso do administrador pela tela:
 * entra com a senha provisória, é levado a criar a própria senha e cai no painel. A sessão fica guardada para o
 * vazia.spec.ts abrir as telas; o vazia.teardown.ts apaga a empresa no fim.
 */
preparar('empresa recém-cadastrada: o primeiro acesso pede uma senha nova e leva ao painel', async ({ page, baseURL }) => {
  preparar.setTimeout(120_000);
  // As duas senhas existem só durante a execução: não são impressas nem gravadas.
  const provisoria = randomBytes(18).toString('base64url');
  const nova = `Tela1${randomBytes(18).toString('base64url')}`;
  const saida = execFileSync('npx', ['ts-node', 'prisma/seed-tela-vazia.ts', 'criar'], { cwd: resolve(import.meta.dirname, '../../api'), env: { ...process.env, TELA_SENHA: provisoria }, encoding: 'utf8' });
  const { email, administrador } = JSON.parse(saida.trim().split('\n').at(-1)!) as { email: string; administrador: string };
  const primeiroNome = administrador.split(' ')[0]!;

  const { erros, recusas } = vigiar(page);
  await page.goto('/');
  await expect(page, 'sem sessão, o ProMEC leva para a entrada').toHaveURL(/\/login$/);
  await page.getByLabel('E-mail').fill(email);
  await page.locator('input[type="password"]').fill(provisoria);
  await page.getByRole('button', { name: 'Entrar' }).click();

  await expect(page, 'o primeiro acesso cai na troca de senha').toHaveURL(/\/trocar-senha$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Primeiro acesso, ${primeiroNome}!`);
  // Enquanto a senha não for trocada, qualquer outro endereço devolve para cá.
  await page.goto('/orcamentos');
  await expect(page).toHaveURL(/\/trocar-senha$/);

  const salvar = page.getByRole('button', { name: 'Salvar e entrar' });
  await page.getByLabel('Senha provisória').fill(provisoria);
  await page.getByLabel('Nova senha', { exact: true }).fill('curta1A');
  await page.getByLabel('Repita a nova senha').fill('curta1A');
  await expect(salvar, 'senha com menos de 10 caracteres não passa').toBeDisabled();
  await page.getByLabel('Nova senha', { exact: true }).fill(nova);
  await page.getByLabel('Repita a nova senha').fill(nova);
  await salvar.click();

  await expect(page, 'com a senha trocada, o administrador cai no painel').toHaveURL(/\/$/);
  await expect(page.getByText('Senha trocada. Da próxima vez, entre com a nova.')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(new RegExp(`^(Bom dia|Boa tarde|Boa noite), ${primeiroNome}\\.$`));
  await expect(page.getByRole('link', { name: /^Ainda não há Tabela de Custos vigente\. Publique uma/ }), 'o painel avisa que falta a Tabela de Custos').toBeVisible();
  expect(recusas, 'respostas de erro da API no primeiro acesso').toEqual([]);
  expect(erros, 'erros no console no primeiro acesso').toEqual([]);

  // Dali em diante vale só a senha nova, e o sistema não pede outra troca.
  const anonima = await request.newContext({ baseURL });
  const comProvisoria = await anonima.post('/api/v1/auth/login', { data: { email, senha: provisoria } });
  expect(comProvisoria.status(), 'a senha provisória deixa de valer').toBe(401);
  const comNova = await anonima.post('/api/v1/auth/login', { data: { email, senha: nova } });
  expect(comNova.ok(), `o login com a senha nova respondeu ${comNova.status()}`).toBeTruthy();
  expect(((await comNova.json()) as { trocarSenha: boolean }).trocarSenha).toBe(false);
  await anonima.dispose();

  await page.evaluate(() => window.localStorage.setItem('promec.tema', 'claro'));
  mkdirSync(PASTA_SESSAO, { recursive: true });
  await page.context().storageState({ path: ARQ_SESSAO_VAZIA });
});
