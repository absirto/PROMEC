# Identidade do ProMEC

Regras para quem desenha ou programa telas do ProMEC. A decisão de origem está em
`docs/design/redesenho/2026-12-31-especificacao.md` e as pranchas aprovadas em
`docs/design/identidade/project/`.

## 1. Três cores, três papéis

| Cor | Papel |
|---|---|
| Laranja `#FF6A00` | Ação. O botão principal, o item do menu em que a pessoa está, o que está acontecendo agora. |
| Preto `#0A0A0A` | Estrutura. Menu, texto, contornos, o indicador de destaque. |
| Branco `#FFFFFF` | Área de trabalho. Cartões e campos, sobre um fundo cinza muito claro. |

Regras que não têm exceção:

- **Texto sobre laranja é sempre preto** (`text-primary-on`). Branco sobre laranja não passa no contraste.
- **Laranja como texto sobre fundo claro usa `text-primary-text`** (um laranja mais escuro). O laranja puro só serve de fundo.
- **Uma ação laranja por tela.** As outras ações são botões de contorno ou só texto.
- **Estado nunca é dito só pela cor.** Verde, amarelo e vermelho vêm com ícone e palavra.
- **Nenhuma cor escrita no código.** Só tokens. As exceções são os desenhos: `components/Illustrations.tsx`, `features/login/desenho.ts` e o CSS do login.

## 2. Tokens

Os valores ficam em `docs/design/promec-tokens.css` (temas claro, escuro e alto contraste) e chegam ao Tailwind por
`docs/design/tailwind.promec.js`. Use a classe do Tailwind, nunca o `var()` nem o hexadecimal.

| Para | Classe |
|---|---|
| Fundo da página | `bg-canvas` |
| Cartão, campo, barra de cima | `bg-surface-1` |
| Linha de destaque leve, cabeçalho de tabela | `bg-surface-2` |
| Trilho de barra, bloco neutro, linha clicável | `bg-surface-3` |
| Borda de cartão | `border-border` |
| Borda de campo e de controle | `border-border-strong` |
| Texto principal | `text-ink-1` |
| Texto de apoio | `text-ink-2` |
| Texto discreto (unidade, seta, legenda curta) | `text-ink-3` |
| Botão principal, item atual | `bg-primary text-primary-on` |
| Destaque suave em laranja | `bg-primary-soft text-primary-text` |
| Em dia | `bg-ok-soft text-ok` |
| Atenção | `bg-warn-soft text-warn` |
| Problema | `bg-bad-soft text-bad` |
| Neutro, informação | `bg-neutral-soft text-neutral` |
| Menu preto | `bg-menu text-menu-text`, rótulo de grupo em `text-menu-label` |
| Indicador de destaque | `bg-kpi text-kpi-text`, número em `text-kpi-num` |

Cada par de texto e fundo desta tabela é conferido por `apps/web/src/test/tokens.test.ts` nos três temas
(4,5:1 para texto, 3:1 para contornos). Cor nova entra no arquivo de tokens e no teste, juntos.

Nomes antigos (`steel`, `info`, `run`, `signal`, `hero`, `hazard`) ainda existem como apelidos das cores novas,
para as telas não quebrarem. Não use em código novo; ao mexer numa tela, troque pelo nome novo.

## 3. Letra

- **Barlow Semi Condensed** (`font-display`) em títulos e números grandes.
- **IBM Plex Sans** (`font-sans`) no resto.
- Números que se comparam em coluna levam `tnum`, para os dígitos alinharem.
- Corpo em 16 px. O menor texto é 13 px, e só em legenda. Nada de texto em cinza claro sobre branco.

| Uso | Classe |
|---|---|
| Título da página (h1) | `font-display` com `text-[clamp(28px,3.4vw,38px)]`, já dentro do `HeroBand` |
| Título de cartão (h2) | `font-display text-title-2` (23 px), já dentro do `CardHeader` |
| Número de indicador | `font-display tnum`, 28 a 36 px |
| Texto | 15 a 16 px |
| Apoio e legenda | 14 px (`text-[14px]`) e 13 px (`text-caption`) |

## 4. Forma e toque

- Raios: campo e controle 12 (`rounded-control`, `rounded-field`), botão 14 (`rounded-button`), cartão 20 (`rounded-card`), painel e janela 24 (`rounded-panel`, `rounded-sheet`).
- Cartão: fundo branco, borda cinza, sem sombra.
- Altura do botão: 48 (`md`, o padrão) e 56 (`lg`, no Modo Operador). A versão de 36 (`sm`) só em linha de tabela no computador.
- Tudo o que se toca tem pelo menos 44 por 44 px; no Modo Operador, 56.
- Foco sempre visível: contorno de 3 px, preto no tema claro, branco no escuro e amarelo no alto contraste. Sobre o menu preto é branco.

## 5. Vidro líquido

Só em três lugares: a tela de login, os menus suspensos (usuário, notificações, avisos) e as janelas (`Modal`).
Cartões e barras são foscos. No Chromium, em telas a partir de 961 px, o vidro refrata o que passa por trás
(`components/useLenteLiquida.ts`); nos outros casos fica o desfoque comum, e quem pede menos transparência vê um painel fosco.

## 6. Moldura

- **Menu preto** de 264 px à esquerda, a partir de 1024 px. Principal, Comercial e Operação ficam sempre à vista; as outras áreas abrem e fecham em "Mais áreas". O grupo da tela aberta abre sozinho. A estrutura está em `layout/menu.ts`: tela nova entra lá.
- **Barra de cima** reta e branca: nome da tela, tabela de custos vigente, tema, notificações e usuário.
- **Barra de baixo** preta no celular e no tablet: até quatro atalhos e "Mais", que abre o menu completo.
- Login, Modo Operador, laudo e portal do cliente não têm moldura.

## 7. Componentes

| Componente | Quando usar |
|---|---|
| `HeroBand` | Cabeçalho de toda tela: `sobretitulo` (data ou caminho), `titulo`, `texto` e `acoes` à direita. Os filhos são os indicadores. |
| `HeroKpi` | Indicador em cartão. Só um com `destaque` por tela (preto com número laranja). |
| `Button` | `primario` (um por tela), `secundario` (contorno), `terciario` (só texto), `perigo` (contorno vermelho). |
| `Card` e `CardHeader` | Blocos de conteúdo. Ligação do cabeçalho com 44 px de altura de toque. |
| `Field` e `.campo` | Rótulo sempre em cima do campo. Erro com ícone e frase junto do campo. |
| `Pill` | Estado com ícone e palavra: `ok`, `warn`, `bad`, `neutral`, `primary`. |
| `DataTable`, `Listagem`, `.rt` | Listas. No celular e no tablet em pé (até 899 px) cada linha vira um cartão. Números à direita. |
| `Abas`, `FiltroChips` | 44 px de altura. |
| `FormHeader`, `Secao`, `NavSecoes` | Telas de cadastro: emblema preto com as iniciais, seções em cartão e índice lateral. |
| `Modal` | Janela de vidro sobre fundo escurecido. |
| `EmptyState`, `Carregando`, `ErroEstado`, `Aviso` | Vazio, carregando, erro e aviso. Toda tela trata os três primeiros. |

## 8. Ao mexer numa tela

Trocas mais comuns:

| Em vez de | Use |
|---|---|
| `text-white` sobre `bg-primary` | `text-primary-on` |
| `text-white` sobre `bg-ok`, `bg-bad`, `bg-ink-1` | `text-surface-1` |
| `bg-steel`, `text-steel`, `bg-steel-soft` | `bg-ink-1`, `text-ink-1`, `bg-neutral-soft text-neutral` |
| `bg-info-soft text-info` | `bg-neutral-soft text-neutral` |
| `bg-run-soft text-run` | `bg-primary text-primary-on` |
| `bg-signal` | `bg-primary` |
| `variante="vidro"` | `variante="secundario"` |
| `mono` (para alinhar números) | `tnum` |
| `rounded-[16px]`, `rounded-[18px]` em blocos | `rounded-button` ou `rounded-card` |
| cor hexadecimal ou `rgba()` | o token correspondente |
| `text-ink-3` em texto que a pessoa precisa ler | `text-ink-2` |

Lista de conferência, a mesma para as 47 telas:

1. Cabeçalho no padrão novo, com uma única ação principal em laranja.
2. Nenhuma cor escrita direto no código; só tokens.
3. Carregando, vazio e erro tratados com os componentes comuns.
4. Sem rolagem lateral e sem texto cortado em 375, 768, 1024 e 1440 px.
5. Tudo o que se toca tem pelo menos 44 por 44 px (56 no Modo Operador).
6. Dá para usar só com o teclado, com foco sempre visível.
7. Passa na verificação automática de acessibilidade nos três temas.
8. Tem o seu teste de tela.

## 9. Testes que guardam estas regras

| Regra | Teste |
|---|---|
| Contraste dos tokens nos três temas | `apps/web/src/test/tokens.test.ts` |
| Nenhuma cor no código | `apps/web/src/test/corFixa.test.ts` (cor escrita só nos desenhos: `Illustrations.tsx` e o torno do login) |
| Menu, permissões e atalhos do celular | `apps/web/src/layout/menu.test.ts` |
| Cada tela abre, tem título, não rola para o lado e não corta texto | `apps/web/tela/fumaca.spec.ts` |
| Acessibilidade nos três temas | `apps/web/tela/acessibilidade.spec.ts` |
| Os componentes comuns seguem as regras (um laranja, um título, estados anunciados) | `apps/web/src/components/identidade.test.tsx` |
| Os caminhos do dia a dia funcionam de ponta a ponta | `apps/web/tela/fluxos.spec.ts` |
| Instala, abre sem rede e não guarda dados da API | `apps/web/tela/pwa.spec.ts` |

Como rodar: `npm test` (componentes) e `npm run test:tela` (telas; precisa do banco no ar).
