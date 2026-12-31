# Redesenho do ProMEC, etapa 0 (Fundação): plano de implementação

**Objetivo:** Trocar a identidade do ProMEC para laranja, preto e branco na base do front (tokens, moldura, componentes comuns, login e painel) e montar os testes de tela com a fumaça nas 47 telas.

**Arquitetura:** Os nomes das variáveis `--pm-*` continuam e só os valores mudam, então as 45 telas que ainda não foram revistas trocam de cor sem edição. As famílias que saem (`steel`, `info`, `run`, `signal`, `hero`, `hazard`) viram apelidos das cores novas até as etapas 1 a 5 migrarem cada tela. Moldura, componentes comuns, login e painel são reescritos a partir das pranchas em `docs/design/identidade/project/`.

**Tecnologias:** React 18, Vite 5, Tailwind 3, Vitest 2 (jsdom), Playwright com `@axe-core/playwright` (dependências novas), NestJS e Prisma só para a carga de dados dos testes de tela.

**Especificação:** `docs/design/redesenho/2026-12-31-especificacao.md` (seções 5.1 a 5.4, 5.7 e 8, item 1).

---

## Antes de começar

1. O trabalho de BI e a correção dos links de notificação estão sem commit em `main`. Eles tocam `Sidebar.tsx`, `Painel.tsx` e `App.tsx`, que este plano reescreve. Precisam ser comitados antes.
2. Criar o ramo de trabalho:

```bash
git switch -c redesenho/fundacao
```

3. Os passos "Commit" deste plano seguem a regra do projeto: Conventional Commits em português, sem assinatura de ferramenta. Só são executados com a autorização de quem é dono do repositório.
4. Todos os comandos partem da raiz do repositório.

## Mapa de arquivos

**Criados**

| Arquivo | Responsabilidade |
|---|---|
| `apps/web/src/test/tokens.ts` | Ler os temas do arquivo de tokens e calcular contraste |
| `apps/web/src/test/tokens.test.ts` | Falhar se algum par de texto e fundo ficar abaixo do mínimo |
| `apps/web/src/test/corFixa.test.ts` | Catraca: nenhuma cor hexadecimal nova no código |
| `apps/web/src/layout/menu.ts` | Grupos do menu, permissões, grupos abertos e atalhos do celular |
| `apps/web/src/layout/menu.test.ts` | Testes do modelo do menu |
| `apps/web/src/layout/BarraInferior.tsx` | Barra de atalhos do celular e do tablet |
| `apps/web/src/lib/saudacao.ts` | `saudacaoAgora`, que hoje mora em `Login.tsx` |
| `apps/web/src/components/useLenteLiquida.ts` | Refração do vidro (Chromium, tela larga) |
| `apps/web/src/features/login/BotaoLiquido.tsx` | Botão de vidro do login |
| `apps/web/src/features/login/ciclo.ts` | Geometria e ciclo do torno, sem DOM |
| `apps/web/src/features/login/ciclo.test.ts` | Testes do ciclo |
| `apps/web/src/features/login/desenho.ts` | Desenho do torno e das fagulhas no canvas |
| `apps/web/src/features/login/TornoAnimado.tsx` | Componente React que liga o canvas |
| `apps/web/src/features/login/login.css` | Estilos só do login |
| `apps/api/prisma/seed-tela.ts` | Empresa de teste para os testes de tela |
| `apps/web/playwright.config.ts` | Tamanhos de tela, servidores e sessão |
| `apps/web/tela/preparar.setup.ts` | Semear, entrar e guardar a sessão |
| `apps/web/tela/telas.ts` | As 47 telas e os seus endereços |
| `apps/web/tela/fumaca.spec.ts` | Fumaça nas 47 telas |
| `apps/web/tela/acessibilidade.spec.ts` | Verificação automática no login e no painel |

**Modificados**

`docs/design/promec-tokens.css`, `docs/design/tailwind.promec.js`, `apps/web/src/styles.css`, `apps/web/index.html`, `apps/web/src/layout/{AppShell,Sidebar,Topbar,Notificacoes}.tsx`, `apps/web/src/components/{Button,Card,HeroBand,Field,DataTable,Abas,Modal,GlassPanel,Form,Illustrations}.tsx`, `apps/web/src/pages/{Login,Painel}.tsx`, os pontos de compatibilidade da tarefa 7, `apps/web/package.json`, `package.json`, `.gitignore`, `README.md`.

---

### Task 1: Tokens novos e teste de contraste

**Files:**
- Create: `apps/web/src/test/tokens.ts`
- Create: `apps/web/src/test/tokens.test.ts`
- Modify: `docs/design/promec-tokens.css` (arquivo inteiro)

- [ ] **Step 1: Escrever o leitor de tokens**

`apps/web/src/test/tokens.ts`:

```ts
export const TEMAS = ['claro', 'escuro', 'alto-contraste'] as const;
export type Tema = (typeof TEMAS)[number];

const SELETOR: Record<Tema, RegExp> = {
  claro: /:root|\[data-theme="claro"\]/,
  escuro: /\[data-theme="escuro"\]/,
  'alto-contraste': /\[data-theme="alto-contraste"\]/
};

/** Devolve, por tema, uma função que dá o valor final de um token (`text-1` → o hexadecimal dele), já seguindo os `var()`. */
export function lerTemas(css: string): Record<Tema, (nome: string) => string> {
  const limpo = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  const bloco = (seletor: RegExp) => {
    const vars: Record<string, string> = {};
    for (const m of limpo.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!seletor.test(m[1]!)) continue;
      for (const d of m[2]!.matchAll(/(--pm-[\w-]+)\s*:\s*([^;]+);/g)) vars[d[1]!] = d[2]!.trim();
    }
    return vars;
  };
  const claro = bloco(SELETOR.claro);
  const tema = (t: Tema) => {
    const vars = t === 'claro' ? claro : { ...claro, ...bloco(SELETOR[t]) };
    const valor = (nome: string, fundo = 0): string => {
      const v = vars[nome];
      if (v === undefined) throw new Error(`o token ${nome} não existe no tema ${t}`);
      const ref = /^var\((--pm-[\w-]+)\)$/.exec(v);
      return ref && fundo < 8 ? valor(ref[1]!, fundo + 1) : v;
    };
    return (nome: string) => valor(`--pm-${nome}`);
  };
  return { claro: tema('claro'), escuro: tema('escuro'), 'alto-contraste': tema('alto-contraste') };
}

const canal = (c: number) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

export function luminancia(hex: string): number {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`cor fora do formato #RRGGBB: ${hex}`);
  const n = parseInt(m[1]!, 16);
  return 0.2126 * canal(n >> 16) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255);
}

/** Razão de contraste da WCAG entre duas cores, de 1 a 21. */
export function contraste(a: string, b: string): number {
  const la = luminancia(a), lb = luminancia(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
```

- [ ] **Step 2: Escrever o teste que falha**

`apps/web/src/test/tokens.test.ts`:

```ts
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contraste, lerTemas, TEMAS } from './tokens';

// Lido do disco: o Vitest entrega vazio qualquer `.css` importado, mesmo com `?raw`.
const css = readFileSync(resolve(__dirname, '../../../../docs/design/promec-tokens.css'), 'utf8');

/** Texto sobre fundo: mínimo de 4,5:1. */
const TEXTO: [string, string][] = [
  ['text-1', 'canvas'], ['text-1', 'surface-1'], ['text-1', 'surface-2'], ['text-1', 'surface-3'],
  ['text-2', 'canvas'], ['text-2', 'surface-1'], ['text-2', 'surface-2'], ['text-2', 'surface-3'],
  ['text-3', 'canvas'], ['text-3', 'surface-1'], ['text-3', 'surface-2'], ['text-3', 'surface-3'],
  ['primary-on', 'primary'], ['primary-on', 'primary-fill'],
  ['primary-text', 'canvas'], ['primary-text', 'surface-1'], ['primary-text', 'surface-2'], ['primary-text', 'surface-3'], ['primary-text', 'primary-soft'],
  ['ok', 'ok-soft'], ['ok', 'surface-1'], ['ok', 'surface-2'],
  ['warn', 'warn-soft'], ['warn', 'surface-1'],
  ['bad', 'bad-soft'], ['bad', 'surface-1'], ['bad', 'surface-2'],
  ['neutral', 'neutral-soft'], ['neutral', 'surface-1'],
  ['info', 'info-soft'], ['run', 'run-soft'], ['steel', 'steel-soft'], ['steel', 'surface-1'],
  ['surface-1', 'text-1'], ['surface-1', 'ok'],
  ['menu-text', 'menu'], ['menu-label', 'menu'],
  ['kpi-text', 'kpi-bg'], ['kpi-num', 'kpi-bg'], ['kpi-sub', 'kpi-bg']
];

/** Contornos de campo, foco e barras: mínimo de 3:1. */
const CONTORNO: [string, string][] = [
  ['border-strong', 'canvas'], ['border-strong', 'surface-1'], ['border-strong', 'surface-2'],
  ['focus', 'canvas'], ['focus', 'surface-1'],
  ['bad', 'surface-3'], ['ok', 'surface-3']
];

const temas = lerTemas(css);

describe('tokens de cor', () => {
  it('a marca é laranja, preto e branco', () => {
    expect(temas.claro('primary')).toBe('#FF6A00');
    expect(temas.claro('text-1')).toBe('#0A0A0A');
    expect(temas.claro('surface-1')).toBe('#FFFFFF');
  });

  for (const tema of TEMAS) {
    describe(`tema ${tema}`, () => {
      it.each(TEXTO)('texto %s sobre %s chega a 4,5:1', (frente, fundo) => {
        expect(contraste(temas[tema](frente), temas[tema](fundo))).toBeGreaterThanOrEqual(4.5);
      });
      it.each(CONTORNO)('contorno %s sobre %s chega a 3:1', (frente, fundo) => {
        expect(contraste(temas[tema](frente), temas[tema](fundo))).toBeGreaterThanOrEqual(3);
      });
    });
  }
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm test -w @promec/web -- src/test/tokens.test.ts`
Expected: FAIL. A primeira asserção falha com `expected '#E35D14' to be '#FF6A00'` e as de menu e de destaque com `o token --pm-menu-text não existe no tema claro`.

- [ ] **Step 4: Trocar os tokens**

Substituir todo o conteúdo de `docs/design/promec-tokens.css`:

```css
/* ProMEC · tokens de design: laranja, preto e branco.
   Regras em docs/design/redesenho/2026-12-31-especificacao.md.
   Temas: claro (padrão), escuro e alto contraste. Os pares de texto e fundo são conferidos por
   apps/web/src/test/tokens.test.ts; cor nova entra aqui e no teste. */

:root,
[data-theme="claro"] {
  /* superfícies */
  --pm-canvas: #F4F4F4;
  --pm-base: #EDEDED;
  --pm-surface-1: #FFFFFF;
  --pm-surface-2: #F7F7F7;
  --pm-surface-3: #EFEFEF;
  --pm-border: #DCDCDC;
  --pm-border-strong: #8A8A8A;
  --pm-grid: transparent;

  /* texto */
  --pm-text-1: #0A0A0A;
  --pm-text-2: #454545;
  --pm-text-3: #636363;

  /* marca: laranja é ação e leva sempre texto preto por cima */
  --pm-primary: #FF6A00;
  --pm-primary-fill: #FF6A00;
  --pm-primary-on: #0A0A0A;
  --pm-primary-soft: #FFE8D6;
  --pm-primary-text: #A84300;
  --pm-focus: #0A0A0A;

  /* menu e cartão de destaque */
  --pm-menu: #0A0A0A;
  --pm-menu-border: #0A0A0A;
  --pm-menu-text: #EDEDED;
  --pm-menu-label: #A3A3A3;
  --pm-kpi-bg: #0A0A0A;
  --pm-kpi-text: #FFFFFF;
  --pm-kpi-num: #FF6A00;
  --pm-kpi-sub: #D4D4D4;

  /* estados: sempre com ícone e palavra junto */
  --pm-ok: #0B6B38;   --pm-ok-soft: #E2F3E9;
  --pm-warn: #6B4300; --pm-warn-soft: #FFEFC2;
  --pm-bad: #A8221B;  --pm-bad-soft: #FCE6E4;
  --pm-neutral: #333333; --pm-neutral-soft: #EBEBEB;

  /* nomes antigos, apontando para as cores novas até as telas serem migradas (etapas 1 a 5) */
  --pm-steel: var(--pm-text-1);
  --pm-steel-2: #454545;
  --pm-steel-3: var(--pm-text-1);
  --pm-steel-soft: var(--pm-neutral-soft);
  --pm-info: var(--pm-neutral);
  --pm-info-soft: var(--pm-neutral-soft);
  --pm-run: var(--pm-primary-on);
  --pm-run-soft: var(--pm-primary);
  --pm-signal: var(--pm-primary);
  --pm-hero: #0A0A0A;
  --pm-hazard: var(--pm-bad);

  /* gráficos: orçado em cinza, realizado em preto e margem em laranja; as demais séries são revistas com o BI */
  --pm-chart-material: #1D6FB8;
  --pm-chart-hora: #0F9D76;
  --pm-chart-setup: #E0A100;
  --pm-chart-rateio: #7C5CC4;
  --pm-chart-impostos: #8C8476;
  --pm-chart-margem: var(--pm-primary);
  --pm-chart-orcado: #B5B5B5;
  --pm-chart-real: var(--pm-text-1);

  /* vidro: só em menus suspensos, avisos e janelas */
  --pm-glass-bg: rgba(255, 255, 255, .82);
  --pm-glass-border: rgba(255, 255, 255, .9);
  --pm-glass-blur: 20px;
  --pm-glass-saturate: 1.7;
  --pm-glass-highlight: inset 0 1px 0 rgba(255, 255, 255, .95);
  --pm-glass-shadow: 0 14px 36px rgba(0, 0, 0, .16);

  /* sombras */
  --pm-shadow-1: 0 1px 2px rgba(0, 0, 0, .05);
  --pm-shadow-2: 0 2px 6px rgba(0, 0, 0, .06), 0 24px 48px rgba(0, 0, 0, .12);
  --pm-shadow-3: 0 4px 12px rgba(0, 0, 0, .1), 0 40px 80px rgba(0, 0, 0, .2);

  /* raios */
  --pm-radius-control: 12px;
  --pm-radius-field: 12px;
  --pm-radius-button: 14px;
  --pm-radius-card: 20px;
  --pm-radius-panel: 24px;
  --pm-radius-sheet: 24px;
  --pm-radius-pill: 999px;

  /* tipografia: Barlow em títulos e números grandes, IBM Plex Sans no resto */
  --pm-font-display: 'Barlow Semi Condensed', 'IBM Plex Sans', sans-serif;
  --pm-font-sans: 'IBM Plex Sans', system-ui, sans-serif;
  --pm-font-mono: 'IBM Plex Sans', system-ui, sans-serif;
  --pm-size-display: clamp(32px, 4.2vw, 46px);
  --pm-size-title-1: 46px;
  --pm-size-title-2: 23px;
  --pm-size-headline: 17px;
  --pm-size-body: 16px;
  --pm-size-callout: 14px;
  --pm-size-caption: 13px;
  --pm-size-kpi: 36px;

  /* movimento */
  --pm-ease: cubic-bezier(.2, .8, .2, 1);
  --pm-dur-micro: 200ms;
  --pm-dur-theme: 300ms;
  --pm-dur-panel: 450ms;

  /* alvos de toque */
  --pm-target: 44px;
  --pm-target-operador: 56px;
}

[data-theme="escuro"] {
  --pm-canvas: #050505; --pm-base: #0A0A0A;
  --pm-surface-1: #141414; --pm-surface-2: #1A1A1A; --pm-surface-3: #202020;
  --pm-border: #2E2E2E; --pm-border-strong: #8A8A8A;
  --pm-text-1: #FFFFFF; --pm-text-2: #CFCFCF; --pm-text-3: #A6A6A6;
  --pm-primary-soft: #3A1D08; --pm-primary-text: #FF7A1A; --pm-focus: #FFFFFF;
  --pm-menu: #0D0D0D; --pm-menu-border: #2E2E2E;
  --pm-kpi-bg: #FF6A00; --pm-kpi-text: #0A0A0A; --pm-kpi-num: #0A0A0A; --pm-kpi-sub: #1F1F1F;
  --pm-ok: #6FDB9C; --pm-ok-soft: #11301F;
  --pm-warn: #FFD166; --pm-warn-soft: #3A2C08;
  --pm-bad: #FF9A91; --pm-bad-soft: #3B1512;
  --pm-neutral: #D9D9D9; --pm-neutral-soft: #262626;
  --pm-hero: #141414;
  --pm-chart-orcado: #6E6E6E;
  --pm-glass-bg: rgba(20, 20, 20, .78); --pm-glass-border: rgba(255, 255, 255, .16);
  --pm-glass-highlight: inset 0 1px 0 rgba(255, 255, 255, .2);
  --pm-glass-shadow: 0 14px 36px rgba(0, 0, 0, .6);
  --pm-shadow-1: 0 1px 2px rgba(0, 0, 0, .4);
  --pm-shadow-2: 0 24px 48px rgba(0, 0, 0, .5);
  --pm-shadow-3: 0 40px 80px rgba(0, 0, 0, .6);
}

[data-theme="alto-contraste"] {
  --pm-canvas: #000000; --pm-base: #000000;
  --pm-surface-1: #0A0A0A; --pm-surface-2: #141414; --pm-surface-3: #1F1F1F;
  --pm-border: #9A9A9A; --pm-border-strong: #FFFFFF;
  --pm-text-1: #FFFFFF; --pm-text-2: #EDEDED; --pm-text-3: #D4D4D4;
  --pm-primary-on: #000000; --pm-primary-soft: #1F1F1F; --pm-primary-text: #FF8A33; --pm-focus: #FFD400;
  --pm-menu: #000000; --pm-menu-border: #FFFFFF; --pm-menu-text: #FFFFFF; --pm-menu-label: #D4D4D4;
  --pm-kpi-bg: #000000; --pm-kpi-text: #FFFFFF; --pm-kpi-num: #FF6A00; --pm-kpi-sub: #D4D4D4;
  --pm-ok: #5EEA9C; --pm-ok-soft: #1F1F1F;
  --pm-warn: #FFD400; --pm-warn-soft: #1F1F1F;
  --pm-bad: #FF9B9B; --pm-bad-soft: #1F1F1F;
  --pm-neutral: #E0E0E0; --pm-neutral-soft: #1F1F1F;
  --pm-signal: #FFD400;
  --pm-hero: #000000;
  --pm-chart-orcado: #9A9A9A;
  --pm-glass-bg: #0A0A0A; --pm-glass-border: #FFFFFF; --pm-glass-blur: 0px;
  --pm-glass-highlight: none; --pm-glass-shadow: none;
  --pm-shadow-1: none; --pm-shadow-2: none; --pm-shadow-3: none;
  --pm-size-body: 17px; --pm-size-callout: 16px;
  --pm-target: 56px;
}

/* Modo Operador: aplicável sobre qualquer tema */
[data-density="operador"] {
  --pm-size-body: 17px;
  --pm-size-callout: 16px;
  --pm-target: 56px;
}

@media (prefers-reduced-motion: reduce) {
  :root { --pm-dur-micro: 0ms; --pm-dur-theme: 0ms; --pm-dur-panel: 0ms; }
}
```

- [ ] **Step 5: Rodar e ver passar**

Run: `npm test -w @promec/web -- src/test/tokens.test.ts`
Expected: PASS, 142 testes (1 + 47 pares × 3 temas).

- [ ] **Step 6: Commit**

```bash
git add docs/design/promec-tokens.css apps/web/src/test/tokens.ts apps/web/src/test/tokens.test.ts
git commit -m "feat(web): troca os tokens para laranja, preto e branco com teste de contraste"
```

---

### Task 2: Preset do Tailwind, estilos globais e página base

**Files:**
- Modify: `docs/design/tailwind.promec.js` (arquivo inteiro)
- Modify: `apps/web/src/styles.css` (arquivo inteiro)
- Modify: `apps/web/index.html`

Não há teste de unidade para CSS. A conferência é a compilação e, no fim do plano, a fumaça de tela.

- [ ] **Step 1: Trocar o preset**

Substituir todo o conteúdo de `docs/design/tailwind.promec.js`:

```js
// ProMEC · preset do Tailwind apontando para os tokens de promec-tokens.css
// Uso: presets: [require('./docs/design/tailwind.promec.js')]

module.exports = {
  theme: {
    extend: {
      colors: {
        canvas: 'var(--pm-canvas)',
        base: 'var(--pm-base)',
        surface: { 1: 'var(--pm-surface-1)', 2: 'var(--pm-surface-2)', 3: 'var(--pm-surface-3)' },
        border: { DEFAULT: 'var(--pm-border)', strong: 'var(--pm-border-strong)' },
        ink: { 1: 'var(--pm-text-1)', 2: 'var(--pm-text-2)', 3: 'var(--pm-text-3)' },
        primary: { DEFAULT: 'var(--pm-primary)', fill: 'var(--pm-primary-fill)', on: 'var(--pm-primary-on)', soft: 'var(--pm-primary-soft)', text: 'var(--pm-primary-text)' },
        menu: { DEFAULT: 'var(--pm-menu)', border: 'var(--pm-menu-border)', text: 'var(--pm-menu-text)', label: 'var(--pm-menu-label)' },
        kpi: { DEFAULT: 'var(--pm-kpi-bg)', text: 'var(--pm-kpi-text)', num: 'var(--pm-kpi-num)', sub: 'var(--pm-kpi-sub)' },
        ok: { DEFAULT: 'var(--pm-ok)', soft: 'var(--pm-ok-soft)' },
        warn: { DEFAULT: 'var(--pm-warn)', soft: 'var(--pm-warn-soft)' },
        bad: { DEFAULT: 'var(--pm-bad)', soft: 'var(--pm-bad-soft)' },
        neutral: { DEFAULT: 'var(--pm-neutral)', soft: 'var(--pm-neutral-soft)' },
        // Nomes antigos: os tokens apontam para as cores novas. Saem quando a última tela for migrada.
        steel: { DEFAULT: 'var(--pm-steel)', 2: 'var(--pm-steel-2)', 3: 'var(--pm-steel-3)', soft: 'var(--pm-steel-soft)' },
        signal: 'var(--pm-signal)',
        info: { DEFAULT: 'var(--pm-info)', soft: 'var(--pm-info-soft)' },
        run: { DEFAULT: 'var(--pm-run)', soft: 'var(--pm-run-soft)' },
        chart: {
          material: 'var(--pm-chart-material)', hora: 'var(--pm-chart-hora)', setup: 'var(--pm-chart-setup)',
          rateio: 'var(--pm-chart-rateio)', impostos: 'var(--pm-chart-impostos)', margem: 'var(--pm-chart-margem)',
          orcado: 'var(--pm-chart-orcado)', real: 'var(--pm-chart-real)'
        }
      },
      fontFamily: {
        display: ['Barlow Semi Condensed', 'IBM Plex Sans', 'sans-serif'],
        sans: ['IBM Plex Sans', 'system-ui', 'sans-serif'],
        mono: ['IBM Plex Sans', 'system-ui', 'sans-serif']
      },
      fontSize: {
        display: ['var(--pm-size-display)', { lineHeight: '1.02', fontWeight: '700' }],
        'title-1': ['46px', { lineHeight: '1.02', fontWeight: '700' }],
        'title-2': ['23px', { lineHeight: '1.15', fontWeight: '700' }],
        headline: ['17px', { lineHeight: '1.4', fontWeight: '600' }],
        body: ['var(--pm-size-body)', { lineHeight: '1.5' }],
        callout: ['var(--pm-size-callout)', { lineHeight: '1.5' }],
        caption: ['var(--pm-size-caption)', { lineHeight: '1.4' }],
        kpi: ['36px', { lineHeight: '1.05', fontWeight: '700' }]
      },
      borderRadius: {
        control: '12px', field: '12px', button: '14px', card: '20px', panel: '24px', sheet: '24px'
      },
      boxShadow: {
        1: 'var(--pm-shadow-1)', 2: 'var(--pm-shadow-2)', 3: 'var(--pm-shadow-3)',
        glass: 'var(--pm-glass-highlight), var(--pm-glass-shadow)'
      },
      transitionTimingFunction: { promec: 'cubic-bezier(.2, .8, .2, 1)' },
      transitionDuration: { micro: '200ms', theme: '300ms', panel: '450ms' },
      minHeight: { target: 'var(--pm-target)', operador: '56px' },
      minWidth: { target: 'var(--pm-target)', operador: '56px' }
    }
  },
  plugins: [
    function ({ addComponents }) {
      addComponents({
        '.glass': {
          background: 'var(--pm-glass-bg)',
          backdropFilter: 'blur(var(--pm-glass-blur)) saturate(var(--pm-glass-saturate))',
          border: '1px solid var(--pm-glass-border)',
          boxShadow: 'var(--pm-glass-highlight), var(--pm-glass-shadow)'
        },
        // Fora de uma faixa preta é uma etiqueta neutra; dentro de `.hero` continua vidro claro sobre escuro.
        '.glass-dark': {
          background: 'var(--pm-surface-3)',
          border: '1px solid var(--pm-border)',
          color: 'var(--pm-text-1)'
        },
        '.hero .glass-dark': {
          background: 'rgba(255, 255, 255, .14)',
          backdropFilter: 'blur(18px) saturate(1.6)',
          border: '1px solid rgba(255, 255, 255, .3)',
          color: '#fff'
        },
        '@supports not (backdrop-filter: blur(1px))': {
          '.glass': { background: 'var(--pm-surface-1)' }
        }
      });
    }
  ]
};
```

- [ ] **Step 2: Trocar os estilos globais**

Substituir todo o conteúdo de `apps/web/src/styles.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  html { -webkit-text-size-adjust: 100%; }
  body {
    margin: 0;
    min-height: 100vh;
    font-family: var(--pm-font-sans);
    font-size: var(--pm-size-body);
    line-height: 1.5;
    color: var(--pm-text-1);
    background-color: var(--pm-canvas);
    -webkit-font-smoothing: antialiased;
    transition: background-color var(--pm-dur-theme) var(--pm-ease), color var(--pm-dur-theme) var(--pm-ease);
  }
  h1, h2, h3 { font-family: var(--pm-font-display); }
  a { color: var(--pm-text-1); text-underline-offset: 3px; }
  :focus-visible { outline: 3px solid var(--pm-focus); outline-offset: 2px; border-radius: 6px; }
  ::selection { background: var(--pm-primary); color: var(--pm-primary-on); }
  input, select, textarea, button { font: inherit; color: inherit; }
}

@layer components {
  .mono { font-family: var(--pm-font-mono); font-variant-numeric: tabular-nums; }
  /* Sobre o menu preto o foco é sempre branco, em qualquer tema. */
  .menu-escuro :focus-visible { outline-color: #fff; }
  .glass { position: relative; }
  .hero { background: var(--pm-hero); color: #fff; }
  [data-theme='alto-contraste'] .hero { border: 2px solid #fff; }
  .hazard { background: var(--pm-hazard); }

  .card { background: var(--pm-surface-1); border: 1px solid var(--pm-border); border-radius: var(--pm-radius-card); }

  /* Cartão de indicador: no celular vira uma linha, com o número à direita. */
  [data-theme='alto-contraste'] .kpi { border-color: #fff; }
  @media (max-width: 600px) {
    .kpi { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: 12px; row-gap: 0; padding: 14px 16px; }
    .kpi .kpi-n { grid-column: 2; grid-row: 1 / span 2; font-size: 27px; }
    .kpi .kpi-s { grid-column: 1; grid-row: 2; }
  }

  /* Janela sobre a tela: vidro líquido quase opaco, para o texto continuar legível. */
  .vidro-janela {
    background: linear-gradient(135deg, rgb(255 255 255 / .55), rgb(255 255 255 / .12) 40%, rgb(255 255 255 / .1) 62%, rgb(255 255 255 / .4)), color-mix(in srgb, var(--pm-surface-1) 88%, transparent);
    -webkit-backdrop-filter: blur(20px) saturate(1.7);
    backdrop-filter: blur(20px) saturate(1.7);
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .35), inset 1.5px 1.5px 1px -.5px rgb(255 255 255 / .9), inset -1.5px -1.5px 1px -.5px rgb(255 255 255 / .45), 0 40px 80px -40px rgb(0 0 0 / .6);
  }
  [data-theme='escuro'] .vidro-janela {
    background: linear-gradient(135deg, rgb(255 255 255 / .16), rgb(255 255 255 / .04) 40%, rgb(255 255 255 / .03) 62%, rgb(255 255 255 / .11)), rgb(20 20 20 / .84);
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .18), inset 1.5px 1.5px 1px -.5px rgb(255 255 255 / .6), inset -1.5px -1.5px 1px -.5px rgb(255 255 255 / .3), 0 40px 80px -40px rgb(0 0 0 / .95);
  }
  [data-theme='alto-contraste'] .vidro-janela { background: var(--pm-surface-1); -webkit-backdrop-filter: none; backdrop-filter: none; border: 2px solid #fff; box-shadow: none; }

  .campo {
    display: flex; align-items: center; gap: 8px;
    min-height: 48px; padding: 0 14px;
    border-radius: var(--pm-radius-field);
    background: var(--pm-surface-1);
    border: 1px solid var(--pm-border-strong);
    transition: border-color var(--pm-dur-micro), box-shadow var(--pm-dur-micro);
  }
  .campo:focus-within { border-color: var(--pm-focus); box-shadow: 0 0 0 2px var(--pm-focus); }
  .campo[data-erro='true'] { border-color: var(--pm-bad); box-shadow: 0 0 0 1px var(--pm-bad); }
  .campo input, .campo select, .campo textarea { flex: 1; min-width: 0; width: 100%; border: 0; outline: none; background: transparent; height: 44px; }
  .campo textarea { height: auto; padding: 10px 0; resize: vertical; }
  .campo select { appearance: none; -webkit-appearance: none; cursor: pointer; padding-right: 22px; }
  .campo select option { background: var(--pm-surface-1); color: var(--pm-text-1); }
  .campo .un { color: var(--pm-text-2); font-size: 14px; white-space: nowrap; }

  .chip-ico { width: 38px; height: 38px; border-radius: 10px; display: grid; place-items: center; flex: none; }

  .skeleton { background: linear-gradient(90deg, var(--pm-surface-3) 0%, var(--pm-surface-2) 50%, var(--pm-surface-3) 100%); background-size: 200% 100%; animation: brilho 1.4s linear infinite; border-radius: 8px; }

  .rt { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 15px; }
  .rt th { text-align: left; font-size: 13px; font-weight: 600; color: var(--pm-text-2); padding: 12px 14px; border-bottom: 1px solid var(--pm-border); background: var(--pm-surface-2); white-space: nowrap; }
  .rt td { padding: 14px; border-bottom: 1px solid var(--pm-border); vertical-align: middle; }
  .rt tbody tr { transition: background-color var(--pm-dur-micro); }
  .rt tbody tr[data-link='true'] { cursor: pointer; }
  .rt tbody tr[data-link='true']:hover { background: var(--pm-surface-2); }
  .rt tbody tr:last-child td { border-bottom: 0; }
  @media (max-width: 767px) {
    .rt thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    .rt, .rt tbody, .rt tr, .rt td { display: block; width: 100%; }
    .rt tr { padding: 12px 14px; border-bottom: 1px solid var(--pm-border); }
    .rt td { display: flex; justify-content: space-between; gap: 12px; padding: 4px 0; border: 0; text-align: right !important; }
    .rt td[data-l]::before { content: attr(data-l); color: var(--pm-text-2); font-size: 13px; font-family: var(--pm-font-sans); text-align: left; }
    .rt td[data-principal] { display: block; text-align: left !important; padding-bottom: 8px; }
    .rt td[data-principal]::before { content: none; }
    .rt td[data-abrir] { display: none; }
  }
}

@layer utilities {
  .anim-subir { animation: subir .55s var(--pm-ease) both; }
  .anim-girar { transform-box: fill-box; transform-origin: center; animation: girar 50s linear infinite; }
  .anim-crescer { transform-origin: left; animation: crescer .9s var(--pm-ease) both .15s; }
  .anim-tremer { animation: tremer .4s var(--pm-ease); }
  .anim-pulsar { animation: pulsar 2s ease-in-out infinite; }
  .tnum { font-variant-numeric: tabular-nums; }
}

@keyframes subir { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes girar { to { transform: rotate(360deg); } }
@keyframes crescer { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes brilho { to { background-position: -200% 0; } }
@keyframes tremer { 20%, 60% { transform: translateX(-5px); } 40%, 80% { transform: translateX(5px); } }
@keyframes pulsar { 50% { opacity: .35; } }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 1ms !important; animation-iteration-count: 1 !important; transition-duration: 1ms !important; scroll-behavior: auto !important; }
  .anim-girar, .anim-pulsar, .skeleton { animation: none !important; }
}

@media (prefers-reduced-transparency: reduce) {
  .glass, .vidro-janela { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; background: var(--pm-surface-1) !important; }
}
```

- [ ] **Step 3: Atualizar a página base**

Em `apps/web/index.html`, trocar a linha do `theme-color`:

```html
    <meta name="theme-color" content="#0A0A0A" />
```

e a linha das fontes (sai a IBM Plex Mono, que deixa de ser usada):

```html
    <link href="https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
```

- [ ] **Step 4: Compilar**

Run: `npm run build -w @promec/web`
Expected: termina sem erro. `Sidebar.tsx` ainda usa a classe `glass-steel`, que deixou de existir; isso não quebra a compilação e é resolvido na tarefa 5.

- [ ] **Step 5: Rodar a suíte da web**

Run: `npm test -w @promec/web`
Expected: PASS em todos os arquivos (os 113 que existiam mais os 142 da tarefa 1).

- [ ] **Step 6: Commit**

```bash
git add docs/design/tailwind.promec.js apps/web/src/styles.css apps/web/index.html
git commit -m "feat(web): aplica a identidade nova nos estilos globais e no preset do tailwind"
```

---

### Task 3: Catraca contra cor escrita no código

**Files:**
- Create: `apps/web/src/test/corFixa.test.ts`

A especificação pede um teste que falhe se sobrar cor hexadecimal em `apps/web/src`. Como 23 arquivos de telas ainda não migradas têm cor fixa, o teste nasce com a lista deles. Cada etapa seguinte tira da lista as telas que migrar; o teste falha tanto se aparecer cor num arquivo novo quanto se um arquivo da lista já estiver limpo, para a lista não envelhecer.

- [ ] **Step 1: Escrever o teste**

`apps/web/src/test/corFixa.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

const fontes = import.meta.glob('../**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const HEX = /(?<![&\w])#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/;

/** Desenhos, que são cor por natureza. Ficam para sempre. */
const PERMITIDOS = ['components/Illustrations.tsx', 'features/login/desenho.ts'];

/** Telas ainda não migradas. Cada etapa do redesenho apaga daqui as que migrar. */
const PENDENTES = [
  'components/CompositionBar.tsx',
  'features/financeiro/Ponte.tsx',
  'features/os/componentes.tsx',
  'features/portal/Composicao.tsx',
  'features/portal/portal.ts',
  'lib/rotulos.ts',
  'pages/CentroForm.tsx',
  'pages/ClienteForm.tsx',
  'pages/ClientesLista.tsx',
  'pages/ColaboradorForm.tsx',
  'pages/FluxoCaixa.tsx',
  'pages/FornecedorForm.tsx',
  'pages/ItemForm.tsx',
  'pages/Laudo.tsx',
  'pages/ModoOperador.tsx',
  'pages/OSDetalhe.tsx',
  'pages/OSNova.tsx',
  'pages/OrcamentoEditor.tsx',
  'pages/Planejamento.tsx',
  'pages/PortalOS.tsx',
  'pages/PortalOrcamento.tsx',
  'pages/RelatorioMensal.tsx',
  'pages/TabelaDetalhe.tsx'
];

const comCor = Object.entries(fontes)
  .filter(([caminho, texto]) => !caminho.includes('.test.') && HEX.test(texto))
  .map(([caminho]) => caminho.replace(/^\.\.\//, ''))
  .sort();

describe('cor escrita no código', () => {
  it('só existe nos desenhos e nas telas que ainda vão ser migradas', () => {
    expect(comCor).toEqual([...PERMITIDOS, ...PENDENTES].sort());
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -w @promec/web -- src/test/corFixa.test.ts`
Expected: FAIL. A diferença mostra, de um lado, os arquivos que as tarefas 5 a 10 ainda vão limpar (`components/GlassPanel.tsx`, `components/HeroBand.tsx`, `layout/Sidebar.tsx`, `layout/Topbar.tsx`, `pages/CotacaoDetalhe.tsx`, `pages/Login.tsx`, `pages/Painel.tsx`, `pages/PedidoDetalhe.tsx`) e, do outro, `features/login/desenho.ts`, que ainda não existe. O teste passa no fim da tarefa 10.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/test/corFixa.test.ts
git commit -m "test(web): adiciona catraca contra cor hexadecimal no código"
```

---
### Task 4: Modelo do menu

**Files:**
- Create: `apps/web/src/layout/menu.ts`
- Test: `apps/web/src/layout/menu.test.ts`

O modelo fica separado do desenho para poder ser testado sem navegador e para o menu lateral e a barra do celular usarem a mesma fonte. Os itens "em breve" de hoje não entram: saem do menu até terem tela.

- [ ] **Step 1: Escrever o teste que falha**

`apps/web/src/layout/menu.test.ts`:

```ts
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
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -w @promec/web -- src/layout/menu.test.ts`
Expected: FAIL com `Failed to resolve import "./menu"`.

- [ ] **Step 3: Escrever o modelo**

`apps/web/src/layout/menu.ts`:

```ts
import {
  ArrowDownLeft, ArrowUpRight, BarChart3, Boxes, Building2, CalendarClock, CalendarRange, Cpu, Database, FileText, Hammer, History, Landmark, Layers,
  LayoutDashboard, LineChart, Package, Percent, Receipt, Repeat, Ruler, Settings2, ShoppingCart, Target, Timer, Truck, UserCheck, Users, Wrench, type LucideIcon
} from 'lucide-react';
import { gravar, ler } from '../lib/storage';

export interface ItemMenu {
  rotulo: string;
  /** Nome curto, para a barra do celular. */
  curto?: string;
  icone: LucideIcon;
  to: string;
  /** Permissão que libera o item; várias separadas por barra valem como "qualquer uma". */
  perm: string;
}

export interface GrupoMenu {
  id: string;
  titulo: string;
  icone: LucideIcon;
  /** Grupo sempre à vista; os outros abrem e fecham. */
  fixo?: boolean;
  itens: ItemMenu[];
}

type Pode = (chave: string) => boolean;

export const GRUPOS: GrupoMenu[] = [
  { id: 'principal', titulo: 'Principal', icone: LayoutDashboard, fixo: true, itens: [{ rotulo: 'Painel', icone: LayoutDashboard, to: '/', perm: 'painel.visualizar' }] },
  {
    id: 'comercial', titulo: 'Comercial', icone: FileText, fixo: true,
    itens: [
      { rotulo: 'Orçamentos', icone: FileText, to: '/orcamentos', perm: 'orcamentos.visualizar' },
      { rotulo: 'Oportunidades', icone: Target, to: '/crm', perm: 'crm.visualizar' },
      { rotulo: 'Clientes', icone: Building2, to: '/clientes', perm: 'cadastros.visualizar' }
    ]
  },
  {
    id: 'operacao', titulo: 'Operação', icone: Wrench, fixo: true,
    itens: [
      { rotulo: 'Ordens de Serviço', curto: 'Ordens', icone: Wrench, to: '/ordens-servico', perm: 'os.visualizar' },
      { rotulo: 'Modo Operador', curto: 'Operador', icone: Timer, to: '/operador', perm: 'operador.visualizar' },
      { rotulo: 'Planejamento e Agenda', icone: CalendarRange, to: '/planejamento', perm: 'planejamento.visualizar' },
      { rotulo: 'Agenda da oficina', icone: CalendarClock, to: '/agenda', perm: 'agenda.visualizar' },
      { rotulo: 'Qualidade', icone: Ruler, to: '/qualidade', perm: 'qualidade.visualizar' }
    ]
  },
  {
    id: 'custos', titulo: 'Custos', icone: Layers,
    itens: [
      { rotulo: 'Tabela de Custos e versões', icone: Layers, to: '/tabelas-custos', perm: 'custos.visualizar' },
      { rotulo: 'Custo fixo', icone: Receipt, to: '/custo-fixo', perm: 'custos.visualizar' }
    ]
  },
  {
    id: 'suprimentos', titulo: 'Suprimentos', icone: Package,
    itens: [
      { rotulo: 'Estoque', icone: Package, to: '/estoque', perm: 'estoque.visualizar' },
      { rotulo: 'Compras', icone: ShoppingCart, to: '/compras', perm: 'compras.visualizar' }
    ]
  },
  {
    id: 'financeiro', titulo: 'Financeiro', icone: Landmark,
    itens: [
      { rotulo: 'Contas a receber', icone: ArrowDownLeft, to: '/financeiro/receber', perm: 'financeiro.visualizar' },
      { rotulo: 'Contas a pagar', icone: ArrowUpRight, to: '/financeiro/pagar', perm: 'financeiro.visualizar' },
      { rotulo: 'Fluxo de caixa', icone: LineChart, to: '/financeiro/fluxo', perm: 'financeiro.visualizar' },
      { rotulo: 'Comissões', icone: Percent, to: '/financeiro/comissoes', perm: 'financeiro.visualizar' },
      { rotulo: 'DRE gerencial', icone: BarChart3, to: '/financeiro/dre', perm: 'financeiro.visualizar' },
      { rotulo: 'Recorrências', icone: Repeat, to: '/financeiro/recorrencias', perm: 'financeiro.visualizar' },
      { rotulo: 'Contas e centros de custo', icone: Landmark, to: '/financeiro/contas', perm: 'financeiro.visualizar' }
    ]
  },
  {
    id: 'ativos', titulo: 'Máquinas e pessoas', icone: Cpu,
    itens: [
      { rotulo: 'Centros de trabalho', icone: Cpu, to: '/centros-trabalho', perm: 'custos.visualizar' },
      { rotulo: 'Manutenção', icone: Hammer, to: '/manutencao', perm: 'manutencao.visualizar' },
      { rotulo: 'RH', icone: UserCheck, to: '/rh', perm: 'rh.visualizar' },
      { rotulo: 'Funcionários', icone: Users, to: '/colaboradores', perm: 'cadastros.visualizar' }
    ]
  },
  {
    id: 'cadastros', titulo: 'Cadastros', icone: Database,
    itens: [
      { rotulo: 'Fornecedores', icone: Truck, to: '/fornecedores', perm: 'cadastros.visualizar|compras.visualizar' },
      { rotulo: 'Itens', icone: Boxes, to: '/itens', perm: 'cadastros.visualizar|compras.visualizar|estoque.visualizar' }
    ]
  },
  {
    id: 'indicadores', titulo: 'Indicadores', icone: BarChart3,
    itens: [
      { rotulo: 'Painéis', icone: BarChart3, to: '/bi', perm: 'bi.visualizar' },
      { rotulo: 'Relatório mensal', icone: FileText, to: '/bi/relatorio', perm: 'bi.visualizar' }
    ]
  },
  {
    id: 'configuracoes', titulo: 'Configurações', icone: Settings2,
    itens: [
      { rotulo: 'Usuários e perfis', icone: Users, to: '/configuracoes/usuarios', perm: 'usuarios.visualizar' },
      { rotulo: 'Auditoria', icone: History, to: '/configuracoes/auditoria', perm: 'configuracoes.visualizar|usuarios.visualizar' },
      { rotulo: 'Empresa e parâmetros', icone: Settings2, to: '/configuracoes/parametros', perm: 'configuracoes.visualizar' }
    ]
  }
];

const ve = (i: ItemMenu, pode: Pode) => i.perm.split('|').some(pode);

/** Grupos e itens que o perfil pode abrir. Grupo sem nenhum item liberado some. */
export function gruposVisiveis(pode: Pode): GrupoMenu[] {
  return GRUPOS.map((g) => ({ ...g, itens: g.itens.filter((i) => ve(i, pode)) })).filter((g) => g.itens.length > 0);
}

const casa = (to: string, caminho: string) => (to === '/' ? caminho === '/' : caminho === to || caminho.startsWith(`${to}/`));

/** Item do menu que corresponde à rota. Entre vários, vale o endereço mais específico. */
export function itemDaRota(caminho: string): ItemMenu | null {
  let achado: ItemMenu | null = null;
  for (const g of GRUPOS) for (const i of g.itens) if (casa(i.to, caminho) && (!achado || i.to.length > achado.to.length)) achado = i;
  return achado;
}

export function grupoDaRota(caminho: string): string | null {
  const item = itemDaRota(caminho);
  return item ? GRUPOS.find((g) => g.itens.includes(item))!.id : null;
}

const CHAVE = 'promec.menu.abertos';

export function lerAbertos(): string[] {
  try {
    const v: unknown = JSON.parse(ler(CHAVE) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const gravarAbertos = (ids: string[]) => gravar(CHAVE, JSON.stringify(ids));

export const alternar = (abertos: string[], id: string) => (abertos.includes(id) ? abertos.filter((x) => x !== id) : [...abertos, id]);

const ATALHOS = ['/', '/orcamentos', '/ordens-servico', '/operador'];

/** Atalhos da barra do celular: até quatro, nesta ordem, só os que o perfil pode abrir. */
export function atalhosCelular(pode: Pode): ItemMenu[] {
  const todos = GRUPOS.flatMap((g) => g.itens);
  return ATALHOS.map((to) => todos.find((i) => i.to === to)!).filter((i) => ve(i, pode));
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test -w @promec/web -- src/layout/menu.test.ts`
Expected: PASS, 9 testes.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/layout/menu.ts apps/web/src/layout/menu.test.ts
git commit -m "feat(web): adiciona o modelo do menu com grupos, permissões e atalhos do celular"
```

---

### Task 5: Menu lateral preto, barra inferior e moldura

**Files:**
- Modify: `apps/web/src/layout/Sidebar.tsx` (arquivo inteiro)
- Create: `apps/web/src/layout/BarraInferior.tsx`
- Modify: `apps/web/src/layout/AppShell.tsx` (arquivo inteiro)
- Modify: `apps/web/src/components/Illustrations.tsx` (`LogoProMEC`)
- Modify: `apps/web/src/components/Toast.tsx:27`

- [ ] **Step 1: Ajustar o logotipo**

Texto branco sobre o laranja novo não passa no contraste (2,8:1). Em `apps/web/src/components/Illustrations.tsx`, dentro de `LogoProMEC`, trocar a linha do `<span>`:

```tsx
    <span className={`rounded-control grid place-items-center bg-primary text-primary-on flex-none ${className}`}>
```

e, na linha seguinte, engrossar o traço do `<svg>` de `strokeWidth={1.75}` para `strokeWidth={2.2}`.

- [ ] **Step 2: Reescrever o menu lateral**

Substituir todo o conteúdo de `apps/web/src/layout/Sidebar.tsx`:

```tsx
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, X } from 'lucide-react';
import { LogoProMEC } from '../components/Illustrations';
import { useAuth } from '../lib/auth';
import { alternar, gravarAbertos, grupoDaRota, gruposVisiveis, itemDaRota, lerAbertos, type ItemMenu } from './menu';

const linha = 'flex items-center gap-3 min-h-11 px-3 rounded-control text-[15px] no-underline transition-colors duration-micro';
const rotuloGrupo = 'm-0 px-3 pt-3 pb-1 font-sans text-[13px] font-semibold text-menu-label';

function Item({ i, ativo, onNavegar }: { i: ItemMenu; ativo: boolean; onNavegar: () => void }) {
  return (
    <li>
      <Link to={i.to} onClick={onNavegar} aria-current={ativo ? 'page' : undefined} className={`${linha} ${ativo ? 'bg-primary text-primary-on font-semibold' : 'text-menu-text hover:bg-white/10'}`}>
        <i.icone className="size-5 flex-none" strokeWidth={1.75} aria-hidden />
        <span className="flex-1 min-w-0 truncate">{i.rotulo}</span>
      </Link>
    </li>
  );
}

/** Menu preto: fixo a partir de 1024 px e gaveta abaixo disso (quem abre é o "Mais" da barra inferior). */
export function Sidebar({ aberta, onFechar }: { aberta: boolean; onFechar: () => void }) {
  const { pode } = useAuth();
  const { pathname } = useLocation();
  const grupos = useMemo(() => gruposVisiveis(pode), [pode]);
  const atual = itemDaRota(pathname);
  const grupoAtual = grupoDaRota(pathname);
  const [abertos, setAbertos] = useState(lerAbertos);

  // O grupo da tela aberta abre sozinho. Só o que a pessoa abre ou fecha fica guardado.
  useEffect(() => {
    if (grupoAtual) setAbertos((a) => (a.includes(grupoAtual) ? a : [...a, grupoAtual]));
  }, [grupoAtual]);

  useEffect(() => {
    if (!aberta) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onFechar();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [aberta, onFechar]);

  const trocar = (id: string) => {
    const novo = alternar(abertos, id);
    setAbertos(novo);
    gravarAbertos(novo);
  };
  const fixos = grupos.filter((g) => g.fixo);
  const mais = grupos.filter((g) => !g.fixo);

  return (
    <>
      {aberta && <div className="lg:hidden fixed inset-0 z-30 bg-black/60" onClick={onFechar} aria-hidden />}
      <nav
        id="menu-principal"
        aria-label="Navegação principal"
        className={`menu-escuro fixed z-40 inset-y-0 left-0 w-[264px] max-w-[86vw] flex flex-col bg-menu text-menu-text border-r border-menu-border transition-transform duration-panel ease-promec ${aberta ? 'translate-x-0' : '-translate-x-full invisible'} lg:translate-x-0 lg:visible`}
      >
        <div className="flex items-center gap-3 px-5 pt-5 pb-3">
          <LogoProMEC />
          <span className="font-display text-[26px] font-bold text-white">ProMEC</span>
          <button type="button" onClick={onFechar} aria-label="Fechar menu" className="lg:hidden ml-auto size-11 grid place-items-center rounded-control hover:bg-white/10">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-5 flex flex-col gap-0.5 [scrollbar-width:thin]">
          {fixos.map((g) => (
            <section key={g.id} aria-labelledby={`menu-t-${g.id}`} className="flex flex-col gap-0.5">
              <h2 id={`menu-t-${g.id}`} className={rotuloGrupo}>{g.titulo}</h2>
              <ul className="list-none m-0 p-0 flex flex-col gap-0.5">
                {g.itens.map((i) => <Item key={i.to} i={i} ativo={atual === i} onNavegar={onFechar} />)}
              </ul>
            </section>
          ))}
          {mais.length > 0 && <h2 className={rotuloGrupo}>Mais áreas</h2>}
          {mais.map((g) => {
            const aberto = abertos.includes(g.id);
            return (
              <section key={g.id} className="flex flex-col gap-0.5">
                <h3 className="m-0 font-sans font-normal">
                  <button type="button" onClick={() => trocar(g.id)} aria-expanded={aberto} aria-controls={`menu-g-${g.id}`} className={`${linha} w-full text-left text-menu-text hover:bg-white/10`}>
                    <g.icone className="size-5 flex-none" strokeWidth={1.75} aria-hidden />
                    <span className="flex-1 min-w-0 truncate">{g.titulo}</span>
                    <ChevronDown className={`size-4 flex-none text-menu-label transition-transform duration-micro ${aberto ? 'rotate-180' : ''}`} aria-hidden />
                  </button>
                </h3>
                {aberto && (
                  <ul id={`menu-g-${g.id}`} className="list-none m-0 p-0 pl-4 flex flex-col gap-0.5">
                    {g.itens.map((i) => <Item key={i.to} i={i} ativo={atual === i} onNavegar={onFechar} />)}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </nav>
    </>
  );
}
```

- [ ] **Step 3: Criar a barra inferior**

`apps/web/src/layout/BarraInferior.tsx`:

```tsx
import { Link, useLocation } from 'react-router-dom';
import { MoreHorizontal } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { atalhosCelular, itemDaRota } from './menu';

const celula = 'flex-1 min-w-0 min-h-[52px] flex flex-col items-center justify-center gap-0.5 rounded-control text-[12px] max-[340px]:text-[11px] no-underline';

/** Atalhos do celular e do tablet: até quatro telas e "Mais", que abre o menu completo. */
export function BarraInferior({ onMais, menuAberto }: { onMais: () => void; menuAberto: boolean }) {
  const { pode } = useAuth();
  const { pathname } = useLocation();
  const atual = itemDaRota(pathname);
  return (
    <nav aria-label="Atalhos" className="menu-escuro lg:hidden fixed z-20 inset-x-0 bottom-0 flex gap-0.5 px-1 pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))] bg-menu border-t border-menu-border">
      {atalhosCelular(pode).map((i) => {
        const ativo = atual === i;
        return (
          <Link key={i.to} to={i.to} aria-current={ativo ? 'page' : undefined} className={`${celula} ${ativo ? 'bg-primary text-primary-on font-bold' : 'text-menu-text'}`}>
            <i.icone className="size-[22px]" strokeWidth={1.75} aria-hidden />
            <span className="max-w-full truncate">{i.curto ?? i.rotulo}</span>
          </Link>
        );
      })}
      <button type="button" onClick={onMais} aria-expanded={menuAberto} aria-controls="menu-principal" className={`${celula} text-menu-text`}>
        <MoreHorizontal className="size-[22px]" strokeWidth={1.75} aria-hidden />
        <span>Mais</span>
      </button>
    </nav>
  );
}
```

- [ ] **Step 4: Reescrever a moldura**

Substituir todo o conteúdo de `apps/web/src/layout/AppShell.tsx`:

```tsx
import { useCallback, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { BarraInferior } from './BarraInferior';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { TituloProvider } from './titulo';

export function AppShell() {
  const { logado, usuario } = useAuth();
  const [menu, setMenu] = useState(false);
  const fechar = useCallback(() => setMenu(false), []);
  const loc = useLocation();
  if (!logado) return <Navigate to="/login" replace state={{ de: loc.pathname }} />;
  if (usuario?.trocarSenha && loc.pathname !== '/trocar-senha') return <Navigate to="/trocar-senha" replace />;
  return (
    <TituloProvider>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:top-2 focus:left-2 focus:bg-surface-1 focus:px-4 focus:py-2 focus:rounded-control">
        Pular para o conteúdo
      </a>
      <Sidebar aberta={menu} onFechar={fechar} />
      <div className="lg:pl-[264px] min-h-screen flex flex-col">
        <Topbar />
        <main id="conteudo" className="flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28 lg:pb-12 flex flex-col gap-5">
          <Outlet />
        </main>
      </div>
      <BarraInferior onMais={() => setMenu(true)} menuAberto={menu} />
    </TituloProvider>
  );
}
```

`Topbar` deixa de receber `onMenu`; a tarefa 6 reescreve o componente. Até lá o TypeScript reclama da prop que falta, por isso as tarefas 5 e 6 são comitadas juntas.

- [ ] **Step 5: Subir os avisos acima da barra inferior**

Em `apps/web/src/components/Toast.tsx`, na `div` com `aria-live="polite"`, trocar `bottom-4` por `bottom-[84px] lg:bottom-4`:

```tsx
      <div aria-live="polite" className="fixed z-50 bottom-[84px] lg:bottom-4 right-4 left-4 sm:left-auto sm:w-[400px] flex flex-col gap-2 pointer-events-none">
```

---

### Task 6: Barra de cima

**Files:**
- Modify: `apps/web/src/layout/Topbar.tsx` (arquivo inteiro)
- Modify: `apps/web/src/layout/Notificacoes.tsx:49-55`

A busca sai (não existe ainda). O botão de abrir o menu também sai: no celular quem abre é o "Mais". O seletor de tema fica na barra a partir de 768 px e dentro do menu do usuário abaixo disso, para não espremer a barra no celular.

- [ ] **Step 1: Reescrever a barra**

Substituir todo o conteúdo de `apps/web/src/layout/Topbar.tsx`:

```tsx
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Contrast, KeyRound, Layers, LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useTema, type Tema } from '../lib/theme';
import { api } from '../lib/api';
import type { TabelaResumo } from '../lib/types';
import { iniciais } from '../lib/format';
import { LogoProMEC } from '../components/Illustrations';
import { useTituloAtual } from './titulo';
import { Notificacoes } from './Notificacoes';

const PAPEIS: Record<string, string> = { ADMIN: 'Administração', GESTOR: 'Gestão', ORCAMENTISTA: 'Orçamentos', OPERADOR: 'Operação' };

const TEMAS: { v: Tema; l: string; I: typeof Sun }[] = [
  { v: 'claro', l: 'Tema claro', I: Sun },
  { v: 'escuro', l: 'Tema escuro', I: Moon },
  { v: 'alto-contraste', l: 'Alto contraste', I: Contrast }
];

interface PropsTema { tema: Tema; setTema: (t: Tema) => void }

function SeletorTema({ tema, setTema, grande, className = '' }: PropsTema & { grande?: boolean; className?: string }) {
  return (
    <div role="radiogroup" aria-label="Tema" className={`p-1 rounded-control bg-surface-3 gap-0.5 ${className}`}>
      {TEMAS.map(({ v, l, I }) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={tema === v}
          aria-label={l}
          title={l}
          onClick={() => setTema(v)}
          className={`${grande ? 'size-11' : 'size-9'} grid place-items-center rounded-[9px] transition-colors duration-micro ${tema === v ? 'bg-ink-1 text-surface-1' : 'text-ink-2 hover:text-ink-1'}`}
        >
          <I className="size-[18px]" aria-hidden />
        </button>
      ))}
    </div>
  );
}

function MenuUsuario({ tema, setTema }: PropsTema) {
  const { usuario, sair } = useAuth();
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setAberto(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(false);
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', esc);
    };
  }, [aberto]);
  const item = 'w-full flex items-center gap-2 min-h-11 px-3 rounded-control hover:bg-surface-3 text-[15px] text-ink-1 no-underline';
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setAberto(!aberto)}
        aria-expanded={aberto}
        aria-controls="menu-usuario"
        aria-label={`Menu de ${usuario?.nome ?? 'usuário'}`}
        className="size-11 rounded-full grid place-items-center text-[14px] font-bold bg-ink-1 text-surface-1"
      >
        {iniciais(usuario?.nome)}
      </button>
      {aberto && (
        <div id="menu-usuario" className="glass absolute right-0 top-[52px] w-72 max-w-[calc(100vw-24px)] rounded-card p-2 anim-subir z-50">
          <div className="px-3 py-2 flex flex-col">
            <span className="font-semibold">{usuario?.nome}</span>
            <span className="text-caption text-ink-2 truncate">{usuario?.email}</span>
            <span className="text-caption text-ink-2 mt-1">
              {usuario?.empresa?.nome ? `${usuario.empresa.nome} · ` : ''}
              {usuario?.perfil?.nome ?? PAPEIS[usuario?.papel ?? ''] ?? usuario?.papel}
            </span>
          </div>
          <div className="md:hidden px-3 pb-2 flex items-center justify-between gap-3">
            <span className="text-[14px] text-ink-2">Tema</span>
            <SeletorTema tema={tema} setTema={setTema} grande className="flex" />
          </div>
          <Link to="/trocar-senha" onClick={() => setAberto(false)} className={item}>
            <KeyRound className="size-[18px]" aria-hidden /> Trocar senha
          </Link>
          <button type="button" onClick={() => sair()} className={item}>
            <LogOut className="size-[18px]" aria-hidden /> Sair
          </button>
        </div>
      )}
    </div>
  );
}

export function Topbar() {
  const titulo = useTituloAtual();
  const [tema, setTema] = useTema();
  const verTabela = useAuth().pode('custos.visualizar');
  const vigente = useQuery({ queryKey: ['tabelas-custos', 'vigente'], queryFn: () => api<TabelaResumo>('/tabelas-custos/vigente'), retry: false, staleTime: 60_000, enabled: verTabela });
  return (
    <header className="sticky top-0 z-20 min-h-[68px] px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-2 sm:gap-3 bg-surface-1 border-b border-border">
      <Link to="/" aria-label="ProMEC: ir para o painel" className="lg:hidden flex-none">
        <LogoProMEC className="size-9" />
      </Link>
      <span className="flex-1 min-w-0 truncate font-display text-[22px] sm:text-[24px] font-bold">{titulo}</span>
      {vigente.data && (
        <Link to={`/tabelas-custos/${vigente.data.id}`} className="hidden sm:inline-flex items-center gap-1.5 min-h-11 px-3 rounded-control bg-ok-soft text-ok text-[14px] font-semibold no-underline whitespace-nowrap">
          <Layers className="size-4" aria-hidden />
          Custos {vigente.data.competencia} · v{vigente.data.versao}
          {vigente.data.desatualizada && (
            <>
              <span className="size-2 rounded-full bg-signal" aria-hidden />
              <span className="sr-only">, desatualizada</span>
            </>
          )}
        </Link>
      )}
      <SeletorTema tema={tema} setTema={setTema} className="hidden md:flex" />
      <Notificacoes />
      <MenuUsuario tema={tema} setTema={setTema} />
    </header>
  );
}
```

- [ ] **Step 2: Ajustar as notificações**

Em `apps/web/src/layout/Notificacoes.tsx`, três trocas.

O botão do sino passa a ter 44 px:

```tsx
        className="relative size-11 grid place-items-center rounded-control hover:bg-surface-3">
```

O contador passa a ter texto preto sobre o laranja e letra de 12 px:

```tsx
        {n > 0 && <span className="mono absolute top-0.5 right-0 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-on text-[12px] font-bold grid place-items-center">{n > 99 ? '99+' : n}</span>}
```

O painel suspenso passa a ser de vidro (na linha da `div` com `role="dialog"`, trocar `top-[76px]` por `top-[72px]` e `card shadow-2` por `glass rounded-card`):

```tsx
        <div className="fixed left-3 right-3 top-[72px] sm:absolute sm:left-auto sm:right-0 sm:top-12 sm:w-[380px] glass rounded-card anim-subir z-50 overflow-hidden" role="dialog" aria-label="Notificações">
```

- [ ] **Step 3: Conferir tipos e testes**

Run: `npx tsc --noEmit -p apps/web`
Expected: sem saída (nenhum erro).

Run: `npm test -w @promec/web`
Expected: PASS em tudo, menos `src/test/corFixa.test.ts`, que continua falhando até a tarefa 10 (agora já sem `layout/Sidebar.tsx` e `layout/Topbar.tsx` na diferença).

- [ ] **Step 4: Olhar no navegador**

Run: `npm run dev:web` (e a API, com `npm run dev:api`, se não estiver no ar)

Abrir `http://localhost:5273/`, entrar e conferir em 1440 px e em 390 px:
- menu preto fixo à esquerda; Comercial e Operação à vista; "Mais áreas" com sete grupos fechados; ao abrir `/financeiro/dre` o grupo Financeiro abre sozinho e o item fica laranja com texto preto;
- em 390 px o menu some, aparece a barra inferior com Painel, Orçamentos, Ordens, Operador e Mais; "Mais" abre a gaveta e Esc fecha;
- a barra de cima é reta e branca, sem campo de busca.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/layout apps/web/src/components/Illustrations.tsx apps/web/src/components/Toast.tsx
git commit -m "feat(web): refaz a moldura com menu preto, barra inferior no celular e barra de cima reta"
```

---
### Task 7: Botão, cartão e cabeçalho de página

**Files:** `apps/web/src/components/{Button,Card,HeroBand,Form}.tsx` e os pontos de compatibilidade abaixo.

- [ ] `Button`: primário laranja com texto preto, secundário com contorno preto, raio 14, alturas 36, 48 e 56. A variante `vidro` fica igual à secundária até as telas deixarem de usá-la.
- [ ] `Card`: sem sombra, título em Barlow 23. `Kpi` com o tom `steel` em cinza.
- [ ] `HeroBand`: deixa de ser faixa azul e vira cabeçalho claro (data ou caminho, título, resumo e ações). `HeroKpi` vira cartão; o de destaque é preto com número laranja e, no celular, cada cartão vira uma linha.
- [ ] Compatibilidade com quem contava com a faixa escura: `features/os/componentes.tsx` (passos da OS), `pages/{CotacaoDetalhe,PedidoDetalhe,TabelaDetalhe,OSDetalhe,ClientesLista,PortalOS}.tsx` e `components/Form.tsx` trocam texto branco ou claro fixo por tokens.

### Task 8: Campo, filtros, janela e painel lateral

**Files:** `apps/web/src/components/{Field,DataTable,Abas,Modal,GlassPanel}.tsx`, `apps/web/src/components/useLenteLiquida.ts`.

- [ ] `Field`: erro com ícone e frase junto do campo.
- [ ] `Abas`, `FiltroChips` e `Busca`: 44 px de altura; a busca com raio de campo.
- [ ] `Modal`: painel `vidro-janela` sobre fundo escurecido, com refração pelo `useLenteLiquida` no Chromium em tela larga.
- [ ] `GlassPanel`: placa preta no lugar do degradê laranja e azul.

### Task 9: Login

**Files:** `apps/web/src/lib/saudacao.ts`, `apps/web/src/features/login/{ciclo.ts,ciclo.test.ts,desenho.ts,TornoAnimado.tsx,BotaoLiquido.tsx,login.css}`, `apps/web/src/pages/Login.tsx`.

- [ ] `ciclo.ts` com a geometria e `estadoTorno(t)`; teste do ciclo (dois passes por peça, repetição, limites do carro).
- [ ] `desenho.ts`: o código do canvas da prancha `docs/design/identidade/project/Login.dc.html` (linhas 183 a 545), com tipos, parando quando a aba fica oculta.
- [ ] `Login.tsx`: mesma lógica de hoje (entrar, erros, saudação, volta para a tela de origem) no desenho aprovado, sem slogan, sem subtítulo de venda e sem a linha "Esqueceu a senha?". O torno é carregado à parte, para não pesar nas outras telas.

### Task 10: Painel

**Files:** `apps/web/src/pages/Painel.tsx`.

- [ ] Cabeçalho com a ação "Novo orçamento", quatro indicadores, e duas colunas: à esquerda "Precisa de você", Ocupação e a hora de cada máquina; à direita chão de fábrica, dinheiro, estoque, máquinas e pessoas, indicadores e atalhos.
- [ ] Depois desta tarefa a catraca de cor (`corFixa.test.ts`) passa.

### Task 11: Testes de tela

**Files:** `apps/web/playwright.config.ts`, `apps/web/tela/{preparar.setup.ts,telas.ts,fumaca.spec.ts,acessibilidade.spec.ts}`, `apps/api/prisma/seed-tela.ts`, `apps/web/package.json`, `package.json`, `.gitignore`, `README.md`.

- [ ] Dependências: `@playwright/test` e `@axe-core/playwright`, usando o Chrome já instalado na máquina.
- [ ] `seed-tela.ts` cria a empresa "Oficina de Teste de Tela" com uma senha gerada a cada execução; a sessão fica em `apps/web/tela/.sessao/`, fora do git.
- [ ] Fumaça: as 47 telas em 375×812, 768×1024, 1024×768 e 1440×900, sem erro no console, com título, sem rolagem lateral e sem texto cortado. Cada tela deixa uma imagem em `apps/web/test-results/` para a conferência visual.
- [ ] Acessibilidade automática no login e no painel, nos três temas, em 375 e 1440 px.
- [ ] Comandos: `npm run test:tela`, `npm run test:e2e` e `npm run test:tudo` na raiz.

### Task 12: Conferência

- [ ] `npx tsc --noEmit -p apps/web`, `npm test`, `npm run build -w @promec/web` e `npm run test:tela` passam.
- [ ] Conferência visual das imagens da fumaça: nenhuma tela ilegível depois da troca de tokens. O que destoar e for pequeno é corrigido aqui; o resto entra na etapa da área correspondente.
