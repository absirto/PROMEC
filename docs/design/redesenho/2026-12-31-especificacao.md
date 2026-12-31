# Redesenho da identidade do ProMEC

Data: 31/12/2026. Situação: direção visual aprovada; especificação aguardando revisão.

## 1. Objetivo

Refazer as 47 telas do ProMEC na identidade da empresa que vai usar o sistema: laranja, preto e branco, com contraste conferido. O sistema tem de ficar fácil de usar sem treinamento, funcionar do celular ao monitor, poder ser instalado como aplicativo (PWA) e sair com manuais e com testes de tela e de API.

O redesenho muda aparência, navegação e organização das telas. Não muda regra de negócio nem contrato da API.

## 2. O que já está decidido

A proposta visual foi aprovada em três rodadas e está guardada em `docs/design/identidade/project/` (`Login`, `Login-Celular`, `Painel`, `Painel-Celular`, `Fundamentos`)

Decisões:

| Tema | Decisão |
|---|---|
| Cores | Laranja `#FF6A00`, preto `#0A0A0A`, branco `#FFFFFF`. O resto é cinza. |
| Papel de cada cor | Laranja é ação e o que está acontecendo agora. Preto é estrutura (menu, títulos, texto). Branco é onde se lê e se digita. |
| Texto sobre laranja | Sempre preto (6,8:1). Branco sobre laranja não passa (2,8:1). |
| Laranja em texto | Sobre fundo claro usa-se o laranja escuro `#A84300` (6,0:1). |
| Telas de trabalho | Fundo claro, menu preto. Tema escuro e alto contraste continuam existindo. |
| Login | Fundo preto, torno mecânico animado em vista 3/4 e com aparência de metal, fagulhas, painel de vidro líquido com refração, botão líquido. Sem slogan, sem subtítulo e sem a linha "Esqueceu a senha?". |
| Vidro líquido | Só no login, nos menus suspensos e nas janelas sobre a tela. Tabelas e formulários ficam em superfície lisa. |
| Estados | Verde, amarelo e vermelho só para dizer como algo está, sempre com ícone e palavra. |
| Letras | Barlow Semi Condensed em títulos e números, IBM Plex Sans no texto. São as fontes que o sistema já usa. |

## 3. Fora do escopo

- Regras de negócio, cálculos do motor e contrato da API.
- Funcionalidades novas. Duas consequências práticas:
  - A busca global não existe hoje (o campo está desabilitado, "em breve"). A prancha do painel mostra o campo; ele só entra na barra quando a busca existir.
  - Os itens de menu sem tela ("em breve") saem do menu até existirem.
- Aplicativo nativo. "Desktop" aqui é o PWA instalado no Chrome ou no Edge e o layout para telas a partir de 1024 px.

## 4. Ponto de partida

O front já está preparado para a troca:

- As cores vêm de variáveis `--pm-*` em `docs/design/promec-tokens.css`, expostas ao Tailwind por `docs/design/tailwind.promec.js`. Há três temas: claro, escuro e alto contraste (`apps/web/src/lib/theme.ts`).
- As telas usam componentes comuns: `Button` (58 arquivos), `EmptyState` (55), `Card` (51), `Pill` (44), `Field` (41), `HeroBand` (32), `Modal` (29), `DataTable` (19).
- 30 arquivos têm cor escrita direto no código (`#1E1B16`, `#15395A`, `#E35D14` e outras). Essas não mudam com os tokens e precisam ser trocadas à mão.
- Testes que existem: motor 63, API unitários 19, API de ponta a ponta 78 casos num arquivo só (`apps/api/test/api.e2e-spec.ts`), web 113. Não há teste de tela em navegador. O módulo de BI não tem teste de API.
- Não há PWA: sem manifesto, sem service worker, só um `favicon.svg`. As fontes vêm do Google Fonts.

Há trabalho não comitado na árvore (fase de BI e a correção dos links de notificação). O redesenho começa depois que isso for comitado, para não misturar as duas coisas.

## 5. Desenho da solução

### 5.1 Tokens e temas

Os nomes `--pm-*` continuam; mudam os valores. Assim a maior parte das telas muda de cor sem tocar no código delas.

Tema claro:

| Token | Hoje | Novo |
|---|---|---|
| `canvas` | `#F2EEE7` com grade | `#F4F4F4`, sem grade |
| `surface-1` / `2` / `3` | `#FFFFFF` / `#FBF8F3` / `#F1ECE4` | `#FFFFFF` / `#F7F7F7` / `#EFEFEF` |
| `border` / `border-strong` | `#E2DACD` / `#CFC4B3` | `#DCDCDC` / `#8A8A8A` |
| `text-1` / `2` / `3` | `#1E1B16` / `#4E473D` / `#6E6557` | `#0A0A0A` / `#454545` / `#636363` |
| `primary` e `primary-fill` | `#E35D14` / `#B8460A` | `#FF6A00` |
| `primary-on` | `#FFFFFF` | `#0A0A0A` |
| `primary-text` | `#9A3A06` | `#A84300` |
| `ok` / `ok-soft` | `#0F7A55` / `#DDF3E9` | `#0B6B38` / `#E2F3E9` |
| `warn` / `warn-soft` | `#8A5300` / `#FCEFC7` | `#6B4300` / `#FFEFC2` |
| `bad` / `bad-soft` | `#C0352B` / `#FBE2DF` | `#A8221B` / `#FCE6E4` |
| `neutral` / `neutral-soft` | `#6B6458` / `#ECE7DF` | `#333333` / `#EBEBEB` |

Tema escuro: `canvas` `#050505`, superfícies `#141414` / `#1A1A1A` / `#202020`, borda `#2E2E2E`, texto `#FFFFFF` / `#CFCFCF` / `#A6A6A6`, `primary-text` `#FF7A1A`, estados claros sobre fundos escuros (`#6FDB9C` em `#11301F`, `#FFD166` em `#3A2C08`, `#FF9A91` em `#3B1512`).

Tema de alto contraste: mantém a estrutura atual (preto, bordas brancas, alvos de 56 px, letras maiores) com o laranja alinhado à marca.

Famílias que saem:

- `steel` (azul-aço) deixa de existir. Onde era estrutura vira preto ou cinza; onde era destaque vira laranja.
- `info` (azul) vira neutro.
- `run` (roxo, "em execução") vira o laranja de ação com texto preto.
- `hero`, `sidebar` e `hazard` em degradê deixam de existir.

Tokens novos: `--pm-menu` (fundo do menu), `--pm-menu-text`, `--pm-menu-label`.

As cores dos gráficos (`chart-*`) são revistas na fase que refaz o BI: orçado em cinza, realizado em preto (branco no tema escuro), margem em laranja, e as demais séries escolhidas para se distinguirem também pela luminosidade.

Um teste automático lê o arquivo de tokens e falha se algum par de texto e fundo, em qualquer dos três temas, ficar abaixo de 4,5:1 (3:1 para contornos e barras).

### 5.2 Moldura do aplicativo

`AppShell`, `Sidebar` e `Topbar` são refeitos conforme a prancha do painel.

- **Menu lateral (a partir de 1024 px):** faixa preta fixa de 264 px, sem vidro. Comercial e Operação abertos; Custos, Suprimentos, Financeiro, Máquinas e pessoas, Cadastros, Indicadores e Configurações recolhidos. O grupo da tela aberta abre sozinho. O que a pessoa abrir ou fechar fica lembrado no navegador. Item da tela atual em laranja com texto preto. Permissões continuam filtrando os itens como hoje.
- **Barra de cima:** reta, branca, com título da tela, tabela de custos vigente, tema, notificações e usuário.
- **Celular e tablet (abaixo de 1024 px):** barra inferior preta com até quatro atalhos e "Mais". Os atalhos são os primeiros quatro que o perfil pode ver entre Painel, Orçamentos, Ordens e Operador. "Mais" abre o menu completo em gaveta. A barra respeita a área segura do aparelho.
- **Telas sem moldura:** login, Modo Operador, laudo e portal do cliente continuam em tela cheia.

### 5.3 Componentes de base

Cada componente muda num lugar só e leva a mudança para todas as telas que o usam.

| Componente | Mudança |
|---|---|
| `Button` | Primário laranja com texto preto. Secundário branco com contorno preto. Terciário só texto. Perigo com contorno vermelho. Raio 14. Altura padrão 48 e 56 no Modo Operador; a versão compacta de 36 só em linhas de tabela no computador. Uma ação laranja por tela. |
| `HeroBand` | Deixa de ser faixa azul com ilustração. Vira cabeçalho de página: data ou caminho, título, frase de resumo e a ação principal à direita. Os indicadores viram cartões; o principal é preto com número laranja. |
| `Card` | Fundo branco, borda cinza, raio 20, sem sombra pesada. |
| `Field` e `.campo` | Rótulo sempre em cima. Borda `#8A8A8A`. Erro com borda vermelha, ícone e frase ao lado do campo. |
| `Pill` | Selo com ícone e palavra, nas quatro famílias (em dia, atenção, problema, neutro). |
| `DataTable`, `Listagem`, `.rt` | Fundo liso, cabeçalho discreto, números à direita. No celular cada linha continua virando cartão, como hoje. |
| `Modal` | Painel de vidro líquido sobre fundo escurecido. Refração no Chromium em telas largas, desfoque nos demais, painel fosco para quem pede menos transparência. |
| `Abas`, `Toast`, `EmptyState`, `GlassPanel` | Mesma função, cores novas. Ilustrações em preto e laranja. |

### 5.4 Login

`apps/web/src/pages/Login.tsx` é refeito a partir da prancha aprovada. A lógica atual (autenticação, mensagens de erro, saudação pela hora, volta para a tela de origem) é mantida.

Peças novas, cada uma num arquivo:

- `TornoAnimado`: o canvas com o torno e as fagulhas. Para quando a aba fica oculta, mostra um quadro parado para quem pede menos movimento, limita a densidade de pixels a 2 e só é carregado na tela de login.
- `useLenteLiquida`: aplica a refração ao painel no Chromium em telas a partir de 961 px e deixa o desfoque comum nos outros casos.
- `BotaoLiquido`: o botão de vidro com o brilho que segue o ponteiro.

### 5.5 As 47 telas

Cada tela passa pela mesma lista antes de ser dada como pronta:

1. Cabeçalho no padrão novo, com uma única ação principal em laranja.
2. Nenhuma cor escrita direto no código; só tokens.
3. Carregando, vazio e erro tratados com os componentes comuns.
4. Sem rolagem lateral e sem texto cortado em 375, 768, 1024 e 1440 px.
5. Tudo o que se toca tem pelo menos 44 por 44 px (56 no Modo Operador).
6. Dá para usar só com o teclado, com foco sempre visível.
7. Passa na verificação automática de acessibilidade nos três temas.
8. Tem o seu teste de tela.

Ordem de trabalho:

| Etapa | Telas |
|---|---|
| 0. Fundação | Tokens, moldura, componentes de base, `Login`, `Painel` (2 telas) |
| 1. Comercial | `OrcamentosLista`, `OrcamentoEditor`, `CRM`, `ClientesLista`, `ClienteForm`, `PortalOrcamento` (6) |
| 2. Operação | `OSLista`, `OSNova`, `OSDetalhe`, `Laudo`, `ModoOperador`, `Planejamento`, `Agenda`, `Qualidade`, `PortalOS` (9) |
| 3. Custos e cadastros | `TabelasCustos`, `TabelaDetalhe`, `CustoFixo`, `CentrosLista`, `CentroForm`, `ColaboradoresLista`, `ColaboradorForm`, `ItensLista`, `ItemForm`, `FornecedoresLista`, `FornecedorForm` (11) |
| 4. Suprimentos e financeiro | `Estoque`, `Compras`, `CotacaoDetalhe`, `PedidoDetalhe`, `Titulos`, `FluxoCaixa`, `DRE`, `Comissoes`, `Recorrencias`, `ContasCentros` (10) |
| 5. Ativos, pessoas, indicadores e configurações | `Manutencao`, `RH`, `BI`, `RelatorioMensal`, `Usuarios`, `Auditoria`, `Parametros`, `TrocarSenha`, `NaoEncontrado` (9) |

Casos particulares:

- **Modo Operador:** fundo preto, alto contraste e alvos de 56 px, porque é usado no chão de fábrica, com luva e pressa.
- **Portal do cliente:** fundo claro e sem menu; é a tela que o cliente da oficina vê.
- **Laudo:** continua pensado para impressão, em preto sobre branco.

### 5.6 PWA e desktop

- `vite-plugin-pwa` com manifesto em português: nome ProMEC, cor de tema e de fundo `#0A0A0A`, modo `standalone`, ícones de 192 e 512 px mais a versão mascarável, e atalhos para Novo orçamento, Ordens de Serviço e Modo Operador.
- O service worker guarda a casca do aplicativo (HTML, scripts, estilos, fontes, ícones). As chamadas a `/api` nunca são guardadas: os dados vêm sempre do servidor.
- Sem conexão, o aplicativo abre e mostra um aviso claro de que está sem rede, em vez de uma tela quebrada.
- Quando há versão nova, aparece um aviso com o botão Atualizar.
- O menu do usuário ganha "Instalar aplicativo" quando o navegador permite instalar.
- As fontes passam a ser servidas pelo próprio aplicativo, para funcionar sem rede e sem depender de terceiros.
- `theme-color` acompanha o tema escolhido.

### 5.7 Testes

**De tela**, com Playwright, em quatro tamanhos (375×812, 768×1024, 1024×768 e 1440×900):

- Fumaça: cada uma das 47 telas abre sem erro no console, tem título, não rola para o lado e não corta texto.
- Fluxos: entrar e ver o painel; criar um orçamento, aprovar e gerar a ordem de serviço; apontar no Modo Operador; baixar um título a receber.
- Acessibilidade: verificação automática (axe) sem falha grave ou crítica, nos três temas, em 375 e em 1440 px.
- PWA: manifesto válido, service worker registrado e tela sem conexão.

**De componente**, com Vitest: contraste dos tokens, grupos do menu (abrir, fechar, lembrar), atalhos do celular conforme a permissão e o ciclo do torno (função pura do tempo).

**De API**, ampliando a suíte de ponta a ponta que existe:

- O arquivo único é dividido por módulo.
- Cada rota documentada em `docs/API.md` passa a ter: caso feliz, sem login (401), sem permissão (403), dado inválido (400) onde couber, e acesso a dado de outra empresa negado.
- O módulo de BI, hoje sem teste de API, entra na suíte.

Comandos: `npm run test:tela` e `npm run test:e2e`, mais um `npm run test:tudo` na raiz.

### 5.8 Manuais

Em `docs/manual/`, em português simples e organizados por tarefa ("Como fazer um orçamento"), um arquivo por área do menu:

Primeiros passos (entrar, instalar o aplicativo, trocar o tema), Comercial, Operação, Modo Operador, Custos, Suprimentos, Financeiro, Máquinas e pessoas, Indicadores, Configurações e permissões.

As imagens dos manuais são tiradas por um comando (`npm run manual:telas`) que usa os mesmos testes de tela, para não ficarem desatualizadas.

Para quem desenvolve: `docs/design/IDENTIDADE.md` descreve as regras da identidade (os fundamentos em texto) e o `README` ganha as instruções de teste e de PWA.

## 6. Acessibilidade e desempenho

- Contraste mínimo de 4,5:1 em todo texto, conferido por teste.
- Foco visível: contorno preto de 3 px no claro, branco no escuro e amarelo no alto contraste.
- Quem pede menos movimento vê tudo parado; quem pede menos transparência vê painéis foscos.
- O canvas do torno não entra no pacote das outras telas.
- Estado nunca é dito só pela cor.

## 7. Riscos

| Risco | Como tratar |
|---|---|
| Trocar os tokens quebra telas que ainda não foram revistas | A etapa 0 troca os valores e roda a fumaça em todas as 47 telas antes de seguir. As etapas 1 a 5 refinam. |
| Cores escritas no código ficam para trás | Um teste falha se sobrar cor hexadecimal em `apps/web/src` fora dos arquivos liberados (o torno e as ilustrações). |
| A refração só existe no Chromium | Já previsto: os outros navegadores ficam com o desfoque comum, que foi o aprovado no celular. |
| Service worker servir versão velha | Aviso de atualização e nenhuma resposta de `/api` em cache. |
| Testes de tela dependem do banco | Usam o mesmo banco de teste e a mesma carga de dados da suíte de API. |

## 8. Entrega em etapas

Cada etapa tem o seu plano de implementação e termina com os testes passando.

1. **Fundação:** tokens, teste de contraste, moldura, componentes de base, login, painel, estrutura dos testes de tela e a fumaça nas 47 telas.
2. **PWA:** manifesto, service worker, fontes locais, instalar e atualizar.
3. **Telas, etapas 1 a 5** da tabela da seção 5.5, cada uma com os seus testes de tela.
4. **Testes de API:** divisão por módulo e cobertura das rotas. Não depende das telas e pode andar em paralelo.
5. **Manuais:** depois que as telas estabilizarem.

Pronto quer dizer: as 47 telas passam na lista da seção 5.5, o aplicativo instala e abre sem rede, todas as suítes passam e os manuais cobrem as áreas do menu.

## 9. Decisões que tomei e podem ser mudadas

- A busca global fica fora (seção 3).
- Itens "em breve" saem do menu (seção 3).
- "Desktop" é o PWA instalado, sem aplicativo nativo (seção 3).
- Manuais em arquivos Markdown no repositório; um botão de Ajuda dentro do sistema ficaria como etapa extra.
- Fontes servidas pelo próprio aplicativo (seção 5.6).
