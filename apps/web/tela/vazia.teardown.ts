import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { test as limpar } from '@playwright/test';
import { ARQ_SESSAO_VAZIA } from './telas';

/** Apaga a empresa vazia que o vazia.setup.ts cadastrou e a sessão dela, que deixa de valer. */
limpar('apaga a empresa vazia', () => {
  limpar.setTimeout(60_000);
  execFileSync('npx', ['ts-node', 'prisma/seed-tela-vazia.ts', 'apagar'], { cwd: resolve(import.meta.dirname, '../../api'), encoding: 'utf8' });
  rmSync(ARQ_SESSAO_VAZIA, { force: true });
});
