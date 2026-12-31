# ProMEC — ERP Multi-Segmento com Motor de Precificação por Custos Reais

ERP para oficinas mecânicas, usinagem e caldeiraria, com o preço de cada orçamento formado a partir do custo-hora real de cada centro de trabalho.

## Estrutura

| Pasta | O que é |
| --- | --- |
| `packages/motor` | Motor de custos e precificação (`@promec/motor`): funções puras em TypeScript com `decimal.js`, sem banco nem framework, usadas pelo backend e pelo frontend. Reproduz a planilha de referência ao centavo |
| `apps/api` | Backend NestJS 11 + Prisma 6 + PostgreSQL 16 (`@promec/api`), contrato em `docs/API.md` |
| `apps/web` | Frontend React 18 + Vite + Tailwind (`@promec/web`) em laranja, preto e branco, instalável como aplicativo (PWA); recalcula o orçamento ao vivo com o mesmo motor |
| `docs/` | Especificação, regras de identidade, tokens visuais, manuais do usuário e diagramas |

## Rodando localmente

```bash
npm install
npm run db:up                                   # PostgreSQL em localhost:5442
cp apps/api/.env.example apps/api/.env
npx -w @promec/api prisma migrate deploy        # aplica as migrações
npm run seed -w @promec/api                     # Usinagem Joinville (idempotente)
npm run dev:api                                 # compila o motor; API em http://localhost:3333/api/v1 · Swagger em /api/docs
npm run dev:web                                 # em outro terminal: http://localhost:5273
```

Para só usar o sistema, sem recompilar a cada alteração (bem mais leve na CPU):

```bash
npm run api                                     # compila motor e API e sobe sem watch
npm run web                                     # em outro terminal: build e servidor estático em http://localhost:5273
```

Login de desenvolvimento: `marina@usinagemjoinville.com.br` (gestora) ou `paulo@usinagemjoinville.com.br` (orçamentista), senha `SEED_SENHA` do `.env`.

O seed é idempotente e devolve a empresa de demonstração (Usinagem Joinville) ao estado canônico: refaz financeiro, CRM, portal, manutenção e RH, remove orçamentos, OS e usuários criados em testes e reinicia as numerações. A trilha de auditoria não é apagada.

Para voltar os dados de demonstração ao estado original, rode o seed de novo (`npm run seed -w @promec/api`). Para apagar e recriar o banco de desenvolvimento inteiro: `npm run db:reset` (pede confirmação; nunca use em produção).

Para cadastrar uma empresa vazia, sem dados de exemplo, com o primeiro administrador: `npm run empresa:criar -w @promec/api`, com `EMPRESA_NOME`, `EMPRESA_ADMIN_NOME`, `EMPRESA_ADMIN_EMAIL` e `EMPRESA_ADMIN_SENHA` no ambiente. O comando recusa e-mail que já tem acesso e nunca imprime a senha. Em produção, quem pergunta os dados é o `deploy/criar-empresa.sh` (veja `docs/DEPLOY.md`).

## Testes

```bash
npm test                                        # motor, API (unitários) e web (componentes, contraste dos tokens, menu)
npm run test:e2e                                # API contra o banco local, um arquivo por módulo
npm run test:tela                               # telas no navegador (Playwright) e aplicativo instalável
npm run test:tudo                               # os três acima, em sequência
```

**Testes de API** (`apps/api/test/*.e2e-spec.ts`): cada rota de `docs/API.md` é chamada com sucesso, sem login (401), sem permissão (403), com dados inválidos (400) e por outra empresa. Cada arquivo cria as próprias empresas de teste e apaga no fim; precisam só do banco no ar (`npm run db:up`).

**Testes de tela** (`apps/web/tela/`): precisam do banco no ar. O Playwright sobe a API e o front se não estiverem rodando, usa o Chrome instalado na máquina e cria uma empresa só de teste (`apps/api/prisma/seed-tela.ts`), sem tocar na de demonstração.

| Arquivo | O que confere |
| --- | --- |
| `fumaca.spec.ts` | As 47 telas abrem sem erro, têm título, não rolam para o lado e não cortam texto, em 375, 768, 1024 e 1440 px |
| `acessibilidade.spec.ts` | Verificação automática (axe, WCAG 2.2 A e AA) de todas as telas nos temas claro, escuro e alto contraste |
| `fluxos.spec.ts` | Os caminhos principais de ponta a ponta: entrar, orçar e gerar OS, apontar no Modo Operador, baixar um título |
| `vazia.setup.ts` e `vazia.spec.ts` | Empresa recém-cadastrada e vazia: o primeiro acesso pede uma senha nova e leva ao painel; depois cada item do menu, cada aba e os cadastros novos abrem sem erro e mostram o estado vazio, em 375 e 1440 px. A empresa é criada na hora (`apps/api/prisma/seed-tela-vazia.ts`) e apagada no fim |
| `pwa.spec.ts` | Manifesto, service worker, abertura sem conexão e fontes locais, contra a versão de produção |

```bash
cd apps/web && npx playwright test fumaca --project=celular    # só a fumaça, só no celular
cd apps/web && npx playwright test --project=vazia-desktop     # só as telas da empresa vazia, no computador
node apps/web/tela/resumo.mjs --alvos                          # resumo do que a fumaça mediu (cortes e alvos de toque)
npm run manual:telas                                           # regrava as imagens de docs/manual/img
```

A fumaça deixa uma imagem de cada tela em `apps/web/test-results/telas/<tamanho>/`.

## Aplicativo instalável (PWA)

O front é um PWA: no navegador, o menu do usuário oferece **Instalar aplicativo**; no iPhone, **Compartilhar** e **Adicionar à Tela de Início**.

- O manifesto e o service worker só existem na versão de produção (`npm run web` ou `npm run build -w @promec/web`). Em `npm run dev:web` não há service worker, para não atrapalhar o desenvolvimento.
- O service worker guarda só a casca do aplicativo (telas, estilos, fontes e ícones). Nenhuma resposta de `/api` fica guardada: preço, custo e saldo vêm sempre do servidor.
- Sem rede, a tela continua aberta e avisa **Sem conexão**. Versão nova pede confirmação em **Atualizar**.
- Fontes servidas pelo próprio aplicativo (`@fontsource`), sem depender de serviço externo.
- Em produção o PWA exige HTTPS (em `localhost` funciona sem).
- Ícones: `npm run icones -w @promec/web` regrava `apps/web/public/icones/` e o `favicon.svg` a partir de um só desenho.

## Documentação

| Arquivo | O que é |
| --- | --- |
| `docs/SPEC-ERP-Promec.md` | Especificação completa: visão, análise da planilha de referência, 12 módulos (objetivo, submódulos, regras, automações), arquitetura técnica e roadmap |
| `docs/PROMPT-CLAUDE-DESIGN.md` | Prompt autossuficiente para gerar o front-end no Claude Design, alinhado à SPEC |
| `docs/diagramas/` | Mapa de módulos, estados da OS e roadmap (PNG) |
| `docs/API.md` | Contrato da API da fase 1 |
| `docs/design/IDENTIDADE.md` | Regras da identidade (laranja, preto e branco): cores e papéis, tokens, letra, toque, componentes e a lista de conferência de cada tela |
| `docs/design/` | Tokens (`promec-tokens.css`), preset do Tailwind (`tailwind.promec.js`) e as pranchas aprovadas (`identidade/`) |
| `docs/manual/` | Manuais do usuário, por área, em passo a passo |
| `docs/DEPLOY.md` | Publicação em produção: contêineres, primeira instalação, atualização, cópia do banco e como voltar atrás |
| `docs/referencia/` | Planilha de precificação original (fica fora do Git) |

Decisões fixas: sem emissão fiscal (Financeiro = contas a pagar, contas a receber e fluxo de caixa; impostos só como % na precificação); custo-hora versionado por competência; Centro de Trabalho como abstração única.
