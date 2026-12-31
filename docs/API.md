# API do ProMEC — fase 1

Contrato entre `apps/api` (NestJS) e `apps/web` (React). Base: `/api/v1`. JSON em pt-BR, `camelCase`.

## Convenções

- **Dinheiro, horas e percentuais trafegam como texto decimal** (`"117.7777777778"`, `"0.75"`) para não perder centavos. Percentuais são frações de 0 a 1. Datas em ISO 8601; competência em `AAAA-MM`.
- Toda rota exige `Authorization: Bearer <token>`, exceto `POST /auth/login`. O `tenantId` vem do token; nunca do corpo.
- Erros: `{ "mensagem": "texto para a pessoa", "codigo": "CODIGO_TECNICO", "detalhes"?: any }`. A mensagem segue a voz do produto: explica o porquê e diz o próximo passo. Validação → 400, não encontrado → 404, regra de negócio → 409 ou 422.
- Listas: `{ "itens": [...], "total": n }`, com `?q=` (busca) e `?status=` quando fizer sentido.
- Cálculos sempre com `@promec/motor` (`calcularTabelaCustos`, `calcularOrcamento`, `precoDaHora`). A API não reimplementa fórmula.

## Auth

| Método | Rota | Corpo | Resposta |
| --- | --- | --- | --- |
| POST | `/auth/login` | `{ email, senha }` | `{ token, usuario: { id, nome, email, papel } }`; 401 `CREDENCIAIS` |
| GET | `/auth/me` | | `{ id, nome, email, papel, empresa: { id, nome } }` |

`papel`: `ADMIN` · `GESTOR` · `ORCAMENTISTA` · `OPERADOR`.

## Parâmetros do tenant

`GET /parametros` · `PATCH /parametros`

```json
{ "nomeEmpresa": "Usinagem Joinville", "criterioRateio": "horas", "metodoPreco": "divisor",
  "impostosPadrao": "0.14", "comissaoPadrao": "0", "margemAlvo": "0.2", "margemMinima": "0.15",
  "validadeOrcamentoDias": 15 }
```

## Colaboradores

`GET /colaboradores` · `POST /colaboradores` · `GET|PATCH /colaboradores/:id` · `DELETE /colaboradores/:id` (inativa)

```json
{ "id": "…", "nome": "Paulo Henrique Souza", "funcao": "Operador de torno CNC", "vinculo": "CLT",
  "salario": "5000", "encargos": "3200", "beneficios": "0", "jornadaHoras": "220", "ativo": true,
  "custoMensal": "8200", "custoHora": "37.2727272727",
  "alocacoes": [{ "centroId": "…", "centroNome": "Torno CNC de entrada", "alocacao": "1" }] }
```

`vinculo`: `CLT` · `PJ` · `HORISTA` · `SOCIO`. `custoMensal` e `custoHora` são calculados (somente leitura).

## Centros de trabalho

`GET /centros-trabalho` · `POST /centros-trabalho` · `GET|PATCH /centros-trabalho/:id` · `DELETE /centros-trabalho/:id` (desativa)

```json
{ "id": "…", "codigo": "TCNC-01", "nome": "Torno CNC de entrada", "tipo": "maquina", "status": "ativo",
  "horasExpediente": "220", "eficiencia": "0.75", "manutencao": "700", "insumos": "700", "outros": "0",
  "valorAquisicao": "150000", "valorResidual": "0", "vidaUtilMeses": 60,
  "potenciaKw": "0", "fatorCarga": "0", "tarifaKwh": "0", "pesoManual": null, "areaM2": null,
  "operadores": [{ "colaboradorId": "…", "nome": "Paulo Henrique Souza", "alocacao": "1" }],
  "custoHoraVigente": "117.7777777778" }
```

`tipo` e `status` seguem `TipoCentro` e `StatusCentro` do motor. `custoHoraVigente` vem da Tabela de Custos vigente (ou `null`).

`GET /centros-trabalho/previa?competencia=2026-10` → `ResultadoTabela` do motor com os cadastros atuais e o custo fixo da competência, sem gravar nada (alimenta a prévia ao vivo do formulário e o what-if).

## Custo fixo

| Método | Rota | Observação |
| --- | --- | --- |
| GET | `/custo-fixo/competencias` | `[{ competencia, total, lancamentos }]`, mais recente primeiro |
| GET | `/custo-fixo?competencia=2026-10` | `{ competencia, total, lancamentos: [{ id, categoria, descricao, valor }] }` |
| POST | `/custo-fixo` | `{ competencia, categoria, descricao, valor }` |
| PATCH / DELETE | `/custo-fixo/:id` | |
| POST | `/custo-fixo/copiar` | `{ de: "2026-09", para: "2026-10" }` copia os lançamentos |

`categoria`: `agua` · `alarme` · `aluguel` · `contabilidade` · `luz` · `pessoalAdm` · `pessoalComercial` · `proLabore` · `seguros` · `sistemas` · `tarifas` · `taxasBancarias` · `telefone` · `treinamentos` · `outros`.

## Tabelas de custos

| Método | Rota | Observação |
| --- | --- | --- |
| GET | `/tabelas-custos` | `[{ id, competencia, versao, status, desatualizada, publicadaEm, criadaEm, resumo: { custoFixo, centros, cheioMedio, bloqueios } }]`; `?status=VIGENTE` traz só a tabela em vigor, ou `[]` se não houver |
| GET | `/tabelas-custos/vigente` | igual ao detalhe; 404 `SEM_VIGENTE` se não houver |
| GET | `/tabelas-custos/:id` | `{ …lista, entrada: EntradaTabela, resultado: ResultadoTabela, comparativo?: [{ centroId, nome, anterior, atual, variacao }] }` |
| POST | `/tabelas-custos` | `{ competencia }` → cria versão `RASCUNHO` a partir dos cadastros atuais |
| POST | `/tabelas-custos/:id/recalcular` | só rascunho; refaz a foto dos cadastros |
| POST | `/tabelas-custos/:id/publicar` | 409 `BLOQUEIOS` com `detalhes: Ocorrencia[]`; encerra a vigente anterior |
| DELETE | `/tabelas-custos/:id` | só rascunho |

`status`: `RASCUNHO` · `VIGENTE` · `ENCERRADA`. A versão vigente é imutável. Alterar colaborador, centro, custo fixo da competência vigente ou o critério de rateio marca a vigente como `desatualizada: true`. `comparativo` compara com a vigente anterior (variação em fração).

## Clientes

`GET /clientes?q=` · `POST /clientes` · `GET|PATCH /clientes/:id` · `DELETE /clientes/:id` (inativa)

```json
{ "id": "…", "tipo": "PJ", "documento": "12345678000190", "nome": "Metalúrgica Vale do Itajaí Ltda.",
  "fantasia": "Metalúrgica Vale", "email": "compras@metalvale.com.br", "telefone": "4733330000",
  "cidade": "Blumenau", "uf": "SC", "status": "ATIVO", "observacoes": "",
  "resumo": { "orcamentos": 4, "aprovados": 2, "valorAprovado": "12450.00" } }
```

CPF/CNPJ validado (dígitos) e único por tenant → 409 `DOCUMENTO_DUPLICADO`. `status`: `ATIVO` · `BLOQUEADO` · `INATIVO`.

## Orçamentos

Linha de entrada (o cliente manda; a API completa o custo-hora):

```json
{ "tipo": "operacao", "descricao": "Torneamento", "centroId": "…", "cicloHorasPorPeca": "0.1", "setupHorasPorLote": "3" }
```

Os demais tipos são iguais a `LinhaOrcamento` do motor (`material`, `materialCorte`, `ferramental`, `maoDeObra` com `centroId` no lugar de `custoHora`, `terceiro`, `frete`). Para `operacao` e `maoDeObra`, a API busca `cheioHora` e `rateioHora` do centro na Tabela de Custos referenciada pelo orçamento.

| Método | Rota | Observação |
| --- | --- | --- |
| GET | `/orcamentos?status=&q=` | `{ itens: [{ id, numero, titulo, cliente: { id, nome }, lote, status, versao, precoFinalLote, margemEfetiva, situacaoMargem, validade, atualizadoEm }], total, contagem: { RASCUNHO: n, … } }` |
| POST | `/orcamentos/simular` | corpo do orçamento → `ResultadoOrcamento` sem gravar (usa a tabela vigente ou `tabelaCustosId`) |
| POST | `/orcamentos` | `{ clienteId, titulo, segmento, lote, validade, impostos, comissao, margemAlvo, margemMinima, desconto, metodo, observacoes, linhas }` |
| GET | `/orcamentos/:id` | `{ …cabeçalho, linhas, tabelaCustos: { id, competencia, versao }, tabelaMaisNova: bool, resultado: ResultadoOrcamento, historico: [{ versao, status, precoFinalLote, data }] }` |
| PUT | `/orcamentos/:id` | substitui cabeçalho e linhas; só `RASCUNHO` ou `EM_NEGOCIACAO`. Se já foi enviado, gera nova versão |
| POST | `/orcamentos/:id/enviar` | 409 `MARGEM_ABAIXO_MINIMO` se `exigeAprovacao` e não liberado |
| POST | `/orcamentos/:id/liberar-margem` | `GESTOR`/`ADMIN`; `{ justificativa }` |
| POST | `/orcamentos/:id/negociar` · `/aprovar` · `/recusar` | `/recusar` recebe `{ motivo }` |
| POST | `/orcamentos/:id/atualizar-custos` | troca para a tabela vigente e gera nova versão |

`numero`: `ORC-AAAA-NNNNN` sequencial por tenant. `status`: `RASCUNHO` · `ENVIADO` · `EM_NEGOCIACAO` · `APROVADO` · `RECUSADO` · `EXPIRADO` · `CONVERTIDO`. `segmento`: `OFICINA` · `USINAGEM` · `CALDEIRARIA`. Orçamento aprovado é imutável.

## Painel

`GET /painel`

```json
{ "saudacao": "Bom dia", "usuario": "Marina",
  "tabelaVigente": { "id": "…", "competencia": "2026-10", "versao": 1, "desatualizada": false, "cheioMedio": "117.78" },
  "orcamentos": { "abertos": 5, "valorAberto": "18320.40", "aprovadosMes": 3, "valorAprovadoMes": "9120.00", "taxaConversao": "0.42", "abaixoDoMinimo": 1 },
  "centros": [{ "id": "…", "nome": "Torno CNC de entrada", "tipo": "maquina", "cheioHora": "117.78", "precoHora": "178.45" }],
  "alertas": [{ "tipo": "atencao", "mensagem": "…", "link": "/tabelas-custos/…" }] }
```

## Dados de exemplo (seed)

Empresa **Usinagem Joinville**; login `marina@usinagemjoinville.com.br` (GESTOR) com a senha de desenvolvimento definida em `apps/api/.env.example`. Três centros iguais aos da planilha (Torno CNC de entrada, Fresa CNC 01, Centro de usinagem 02), três operadores (salário 5.000 + encargos 3.200), custo fixo de outubro/2026 de R$ 22.000 em categorias, Tabela de Custos 2026-10 v1 vigente (117,78/h), clientes plausíveis e o orçamento ORC-2026-00128 da bucha de latão H7 (lote 10, desconto 5%, R$ 793,27).

## Ordens de serviço (fase 1b)

Toda conta de custo real × orçado usa `calcularCustoReal` do `@promec/motor`, com o custo-hora da **versão da Tabela de Custos do orçamento de origem** (ou da vigente, para OS sem orçamento). A OS nunca altera o orçamento.

### Estados

`ABERTA` → `EM_FILA` → `EM_EXECUCAO` ⇄ `PAUSADA` → `CONTROLE_QUALIDADE` → `CONCLUIDA` → `ENTREGUE`; `CANCELADA` a partir de qualquer estado antes de `ENTREGUE`. Reprovar no controle de qualidade volta para `EM_EXECUCAO` criando uma operação de retrabalho (`retrabalho: true`, custo da não-qualidade).

| Ação | De → para | Regras |
| --- | --- | --- |
| `POST /orcamentos/:id/converter` | orçamento `APROVADO` → `CONVERTIDO`; cria OS `EM_FILA` | copia linhas: operações viram o roteiro (sequência na ordem das linhas; `maoDeObra` também vira operação, com tempo padrão × fator no setup orçado e ciclo 0), material/ferramental/terceiro/frete viram custos orçados. Corpo opcional `{ prazo }`. Responde a OS criada |
| `POST /ordens-servico` | cria `ABERTA` (serviço rápido, sem orçamento) | `{ clienteId, titulo, segmento, lote, prazo, objeto?, operacoes, custos }`; preço informado em `precoFinalLote`; acima de `parametros.limiteServicoRapido` (padrão R$ 1.500) → 422 `EXIGE_ORCAMENTO` |
| `POST /ordens-servico/:id/liberar` | `ABERTA` → `EM_FILA` | |
| `POST /ordens-servico/:id/operacoes/:opId/iniciar` | `{ colaboradorId, tipo: 'SETUP' \| 'PRODUCAO' }` abre apontamento; OS vai para `EM_EXECUCAO` | 409 `APONTAMENTO_ABERTO` se o colaborador já tem apontamento aberto em outra operação; colaborador precisa estar alocado no centro da operação (422 `NAO_HABILITADO`) |
| `POST /ordens-servico/:id/operacoes/:opId/parar` | fecha o apontamento aberto | `{ quantidadeBoa?, refugo?, observacao? }`; `encerrarSetup?: boolean`; `encerrarOperacao?: boolean`. Quando todas as operações estão encerradas a OS vai para `CONTROLE_QUALIDADE` |
| `POST /ordens-servico/:id/pausar` | `EM_EXECUCAO` → `PAUSADA` | `{ motivo: 'FALTA_PECA' \| 'AGUARDANDO_CLIENTE' \| 'QUEBRA' \| 'FALTA_OPERADOR' \| 'OUTRO', observacao? }` fecha apontamentos abertos e registra ocorrência |
| `POST /ordens-servico/:id/retomar` | `PAUSADA` → `EM_EXECUCAO` | fecha a ocorrência de pausa (duração) |
| `POST /ordens-servico/:id/inspecao` | `CONTROLE_QUALIDADE` → `CONCLUIDA` ou → `EM_EXECUCAO` | `{ aprovada, itens: [{ descricao, esperado?, medido?, conforme }], observacao? }`; reprovada exige `observacao` e cria a operação de retrabalho no centro informado em `centroRetrabalhoId` |
| `POST /ordens-servico/:id/entregar` | `CONCLUIDA` → `ENTREGUE` | `{ recebidoPor, documento?, observacao? }`; grava o custo real final e o desvio |
| `POST /ordens-servico/:id/cancelar` | qualquer (exceto `ENTREGUE`) → `CANCELADA` | `GESTOR`/`ADMIN`; `{ motivo }`; custo já apontado fica como perda |

### Leitura e edição

| Método | Rota | Resposta |
| --- | --- | --- |
| GET | `/ordens-servico?status=&q=&atrasadas=true` | `{ itens: [{ id, numero, titulo, segmento, cliente: { id, nome }, status, prazo, atrasada, progresso, centroAtual, operadorAtual, custoOrcado, custoProjetado, margemOrcada, margemProjetada, situacao, orcamento: { id, numero } \| null }], total, contagem: { ABERTA: n, …, ATRASADAS: n } }` |
| GET | `/ordens-servico/:id` | cabeçalho + `objeto` + `operacoes` + `custos` + `apontamentos` + `ocorrencias` + `inspecoes` + `historico` + `tabelaCustos: { id, competencia, versao }` + `resultado: ResultadoCustoReal` + `alertas` |
| PATCH | `/ordens-servico/:id` | `{ titulo?, prazo?, prioridade?, objeto?, observacoes? }` (não em `ENTREGUE`/`CANCELADA`) |
| POST / PATCH / DELETE | `/ordens-servico/:id/operacoes[/:opId]` | `{ descricao, centroId, colaboradorId?, setupOrcadoHoras, cicloOrcadoHorasPorPeca, sequencia }`; só antes de iniciar a operação; incluir operação não orçada depois da execução exige `justificativa` |
| POST / PATCH / DELETE | `/ordens-servico/:id/custos[/:custoId]` | lançamento real `{ real }` em custo existente ou custo novo `{ descricao, categoria, orcado: "0", real, justificativa }`; real acima do orçado × (1 + 20%) exige `justificativa` (422 `JUSTIFICATIVA_OBRIGATORIA`) |
| GET | `/apontamentos/abertos?colaboradorId=` | apontamentos em aberto (para o Modo Operador) |
| GET | `/operador/fila?colaboradorId=` | operações de OS `EM_FILA`/`EM_EXECUCAO`/`PAUSADA` dos centros em que o colaborador está alocado, ordenadas por prioridade e prazo, com `apontamentoAberto` |

Formatos:

```json
{ "objeto": { "desenho": "BUC-H7-020", "revisao": "C", "material": "Latão C360 Ø25", "placa": null, "veiculo": null, "kmEntrada": null, "projeto": null },
  "operacao": { "id": "…", "sequencia": 10, "descricao": "Torneamento", "centroId": "…", "centroNome": "Torno CNC de entrada", "colaboradorId": "…", "colaboradorNome": "Ricardo Lima",
    "custoHora": "117.7777777778", "setupOrcadoHoras": "3", "cicloOrcadoHorasPorPeca": "0.1", "setupRealHoras": "3.4", "producaoRealHoras": "0.38",
    "quantidadeBoa": 4, "refugo": 0, "setupConcluido": true, "status": "EM_ANDAMENTO", "retrabalho": false },
  "apontamento": { "id": "…", "operacaoId": "…", "colaboradorId": "…", "colaboradorNome": "…", "tipo": "PRODUCAO", "inicio": "…", "fim": null, "horas": null, "quantidadeBoa": 0, "refugo": 0, "observacao": null },
  "ocorrencia": { "id": "…", "tipo": "PAUSA", "motivo": "FALTA_PECA", "inicio": "…", "fim": null, "horas": null, "observacao": "Chapa 3/16 em falta" } }
```

`status` da operação: `PENDENTE` · `EM_ANDAMENTO` · `PAUSADA` · `CONCLUIDA`. `segmento` e `objeto` seguem o perfil: oficina usa `placa`, `veiculo`, `kmEntrada`, `kmSaida`; usinagem usa `desenho`, `revisao`, `material`; caldeiraria usa `projeto`. Horas de apontamento = `fim − inicio` em horas decimais; o real da operação soma os apontamentos por tipo.

`alertas`: estouro de horas por operação (real > orçado × 1,2), OS pausada há mais de 4 h, prazo vencido, margem projetada abaixo da mínima.

`numero`: `OS-AAAA-NNNNN`, sequencial por tenant. `prioridade`: `BAIXA` · `NORMAL` · `ALTA` · `URGENTE`.

### Painel

`GET /painel` ganha `ordens: { emExecucao, pausadas, atrasadas, emQualidade, margemProjetadaMedia }`.

### Seed

A partir do ORC-2026-00124 (aprovado) e de um novo orçamento aprovado da bucha, criar:
- **OS-2026-00041**, da bucha: em execução, setup encerrado em 3,40 h, produção com 0,38 h e 4 peças boas. O resultado deve dar 4,35 h projetadas e margem projetada ≈ 11,3%.
- Uma OS pausada por `FALTA_PECA`.
- Uma OS em fila e atrasada.
- Uma OS em controle de qualidade.
- Uma OS entregue.

Os operadores ficam alocados nos centros.

## Planejamento, agenda e capacidade (fase 1c)

Toda programação usa `planejar` e `prometerPrazo` do `@promec/motor`, que trabalham em capacidade finita, dia a dia. A capacidade de cada centro vem da **mesma base da Tabela de Custos vigente**: `horasExpediente` × `eficiencia` do centro, dividida pelos dias úteis do mês. Divergir essa base é proibido.

### O que entra na fila

- **OS** em `ABERTA`, `EM_FILA`, `EM_EXECUCAO` ou `PAUSADA`: entram as operações não concluídas.
  - Horas restantes = `max(0, horasProjetadas − horasReais)` da operação, vindo de `calcularCustoReal`.
- **Orçamentos `APROVADO`** ainda não convertidos entram como `provisoria: true`, reservando capacidade.
  - O roteiro sai das linhas `operacao` (setup + ciclo × lote) e `maoDeObra` (tempo × fator, × lote quando `base: 'peca'`).
- **Agendamentos** de oficina `MARCADO` ou `CONFIRMADO` entram como `ocupacaoFixa` no box (centro) e no dia.

### Rotas

| Método | Rota | Observação |
| --- | --- | --- |
| GET | `/planejamento?horizonte=60` | `{ hoje, ordens: [{ …OrdemPlanejada, ref: { tipo: 'OS' \| 'ORCAMENTO', id, numero, titulo, cliente, status, prioridade, segmento }, operacoes: [{ …OperacaoPlanejada, descricao, centroNome }] }], centros: [{ …CentroPlanejado, tipo }], semDestino, alertas, filaManual: bool }` |
| PUT | `/planejamento/fila` | `{ ordem: [osId, …] }` grava a posição manual das OS (arrastar e soltar); `GESTOR`/`ADMIN`/`ORCAMENTISTA` |
| DELETE | `/planejamento/fila` | apaga as posições manuais; a fila volta ao automático (prazo, prioridade, atraso) |
| POST | `/planejamento/promessa` | `{ orcamentoId }` ou `{ operacoes: [{ centroId, horas }] }` → `{ fim, ocupacaoMaxima, sobrecarga, alertas }`; não grava nada |
| GET / POST | `/feriados` | `[{ id, data, descricao }]` / `{ data, descricao }` |
| DELETE | `/feriados/:id` | |
| GET / POST | `/centros-trabalho/:id/paradas` | `[{ id, inicio, fim, motivo }]` / `{ inicio, fim, motivo }`; parada nova sugere centros equivalentes (mesmo `tipo`) |
| DELETE | `/centros-trabalho/:id/paradas/:paradaId` | |

O centro de trabalho ganha `diasSemana` (padrão `[1,2,3,4,5]`), editável no `PATCH`.

### Prazo prometido

- O orçamento ganha `prazoPrometido` (opcional no `POST`/`PUT`).
- `GET /orcamentos/:id` passa a trazer `promessa: { fim, ocupacaoMaxima, sobrecarga }`, calculada ao vivo.
- Na conversão, o `prazo` da OS vem, em ordem, do corpo, do `prazoPrometido` ou do `fim` da promessa.
- `PATCH /ordens-servico/:id` que atrase o `prazo` exige `motivoReprogramacao` → 422 `MOTIVO_OBRIGATORIO`. O motivo é registrado no histórico (evento `reprogramada`).

### Agenda da oficina

| Método | Rota | Observação |
| --- | --- | --- |
| GET | `/agendamentos?de=2026-10-20&ate=2026-10-26&centroId=` | `{ itens: [{ id, cliente: { id, nome }, telefone, placa, veiculo, servico, centroId, centroNome, colaboradorId, colaboradorNome, inicio, duracaoHoras, status, osId, observacao }], total }` |
| POST | `/agendamentos` | `{ clienteId?, nomeCliente?, telefone?, placa?, veiculo?, servico, centroId, colaboradorId?, inicio, duracaoHoras, observacao? }`. Conflito de horário no mesmo box ou com o mesmo mecânico → 409 `HORARIO_OCUPADO`. Mecânico não alocado no box → 422 `NAO_HABILITADO`. Fora do expediente do centro → 422 `FORA_DO_EXPEDIENTE` |
| PATCH | `/agendamentos/:id` | reagendar ou editar, com as mesmas validações |
| POST | `/agendamentos/:id/confirmar` · `/chegou` · `/nao-veio` · `/cancelar` | `chegou` com `{ abrirOs: true }` cria OS de oficina `ABERTA` com placa, veículo e serviço, e grava `osId` |

- `status`: `MARCADO` · `CONFIRMADO` · `CHEGOU` · `NAO_VEIO` · `CANCELADO`.
- Expediente da agenda: 08:00 às 18:00 nos `diasSemana` do centro, fora de feriados e paradas.

### Painel

`GET /painel` ganha `ocupacao: [{ centroId, nome, semanaAtual, proximaSemana }]` (frações) e os alertas de sobrecarga e de atraso do planejamento.

### Seed

- Cadastrar os feriados nacionais de 2026 restantes:
  - 02/11
  - 15/11
  - 20/11
  - 25/12
- Cadastrar uma parada preventiva da Fresa CNC 01 na próxima semana.
- Criar um centro de oficina **Box 3 (elevador)**, tipo `box`, com o mecânico **Jonas Ferreira** alocado em 100%.
  - O Box 3 fica **fora** da Tabela de Custos 2026-10 v1, para não mudar o rateio dos números canônicos (117,78/h).
  - Por isso ele aparece com `custoHoraVigente: null` e um aviso "entra na próxima versão da tabela". A agenda e o planejamento usam só a capacidade dele.
- Criar 4 agendamentos na semana corrente:
  - Honda CG 160 2022 · ABC1D23
  - Fiat Toro 2021 · BRA2E19
  - mais dois plausíveis
- Algumas OS e orçamentos com prazos que gerem uma semana de sobrecarga no Torno CNC e um atraso.

## Itens, fornecedores, estoque, compras e qualidade (fase 1d)

Contas de suprimentos e qualidade usam o `@promec/motor`:

- `custoMedioAposEntrada`
- `converterUnidade`
- `sugestaoDeCompra`
- `compararCotacoes`
- `curvaABC`
- `variacaoDePreco`
- `avaliarFornecedor`
- `avaliarMedicao`

Quantidades e valores trafegam como texto decimal. O Financeiro ainda não existe: o recebimento grava `contaPagar: { valor, vencimento, categoria }` no próprio recebimento, para o módulo Financeiro consumir depois.

### Cadastros

**Itens** — `GET /itens?q=&tipo=&abaixoDoMinimo=true` · `POST /itens` · `GET|PATCH /itens/:id` · `DELETE /itens/:id` (inativa)

```json
{ "id": "…", "codigo": "MP-LAT-C360-25", "descricao": "Barra de latão C360 Ø25", "tipo": "MATERIA_PRIMA",
  "unidadeCompra": "kg", "unidadeConsumo": "kg", "fatorConversao": "1", "pesoPorMetroKg": "4.17",
  "custoMedio": "42.00", "ultimoCusto": "42.00", "precoVenda": null, "margemPeca": null,
  "estoqueMinimo": "20", "estoqueMaximo": "80", "fornecedorPreferidoId": "…", "rastreavel": true,
  "categoriaDespesa": "materiaPrima", "ativo": true,
  "saldo": { "fisico": "35", "reservado": "0.9", "disponivel": "34.1" }, "classeABC": "A" }
```

- `tipo`: `MATERIA_PRIMA` · `PECA_REPOSICAO` · `INSUMO` · `FERRAMENTA_GERAL` · `FERRAMENTA_ESPECIFICA` · `PRODUTO_ACABADO` · `SERVICO_EXTERNO`.
- `codigo` é único por tenant (409 `CODIGO_DUPLICADO`).
- O fator de conversão é obrigatório quando as unidades diferem.

**Fornecedores** — `GET /fornecedores?q=` · `POST /fornecedores` · `GET|PATCH /fornecedores/:id` · `DELETE` (inativa)

```json
{ "id": "…", "tipo": "PJ", "documento": "…", "nome": "Metais Joinville Ltda.", "fantasia": "Metais Joinville",
  "email": "…", "telefone": "…", "cidade": "Joinville", "uf": "SC",
  "categorias": ["MATERIA_PRIMA"], "prazoMedioDias": 5, "condicaoPagamento": "28 dias",
  "avaliacao": "4.6", "entregas": 12, "status": "ATIVO",
  "itens": [{ "itemId": "…", "descricao": "…", "ultimoPreco": "42.00", "data": "…" }] }
```

- O documento é validado e único, como em clientes.
- A avaliação vai de 0 a 5 e é recalculada a cada recebimento com `avaliarFornecedor`.

O orçamento passa a aceitar `itemId` nas linhas `material`, `materialCorte` e `ferramental`. A tela sugere `custoUnitario` = custo médio (ou `precoKg` para corte por `pesoPorMetroKg`).

### Estoque

| Método | Rota | Observação |
| --- | --- | --- |
| GET | `/estoque/locais` · POST · PATCH `/:id` | `{ id, nome, tipo: 'ALMOXARIFADO' \| 'PECAS' \| 'MATERIA_PRIMA' \| 'FERRAMENTARIA' }` |
| GET | `/estoque/saldos?localId=&q=&abaixoDoMinimo=true` | por item e local: `{ item: { id, codigo, descricao, unidade, tipo }, localId, localNome, fisico, reservado, disponivel, custoMedio, valor, minimo, situacao: 'ok' \| 'baixo' \| 'zerado' }`, mais `totais: { valor, itensAbaixoMinimo }` |
| GET | `/estoque/movimentos?itemId=&osId=&tipo=&de=&ate=` | `{ itens: [{ id, data, tipo, item, local, quantidade, custoUnitario, valor, lote, origem: { tipo: 'OS' \| 'CENTRO' \| 'RECEBIMENTO' \| 'AJUSTE' \| 'INVENTARIO', id, numero }, usuario, observacao }], total }` |
| POST | `/estoque/movimentos` | `ENTRADA_AVULSA` (exige `justificativa`) · `SAIDA_CENTRO` (insumo ou ferramenta geral contra `centroId`) · `AJUSTE` (`justificativa`) · `TRANSFERENCIA` (`localDestinoId`) · `PERDA` (`motivo`) · `DEVOLUCAO` (sobra de OS, `osId`). Saída acima do disponível → 422 `SALDO_INSUFICIENTE`. Item rastreável sem `loteId` → 422 `LOTE_OBRIGATORIO` |
| GET | `/estoque/lotes?itemId=` | `{ id, codigo, itemId, fornecedor, recebimentoId, data, quantidadeInicial, saldo, certificado: { numero, corrida, norma, observacao } }` |
| GET | `/estoque/consumo-centros?competencia=2026-10` | `[{ centroId, nome, consumido, insumosCadastro, diferenca }]`: proposta de nova média de insumos para o Motor de Custos |
| GET | `/estoque/curva-abc?meses=3` | resultado de `curvaABC` com a descrição do item |
| POST | `/estoque/inventarios` | `{ localId, itens: [{ itemId, loteId?, contado }] }` → gera os `AJUSTE` das diferenças, com auditoria |

- Saída por OS: `POST /ordens-servico/:id/consumos` `{ itemId, quantidade, loteId?, custoId? }`.
  - Baixa ao custo médio do momento e soma `quantidade × custoMedio` ao `real` do custo da OS: o informado em `custoId`, ou o custo de material ligado ao mesmo `itemId`, ou um custo novo com as regras de justificativa existentes.
  - Responde a OS completa.
  - `DELETE /ordens-servico/:id/consumos/:movimentoId` estorna o consumo.
- Reserva:
  - Na conversão de orçamento em OS, as linhas com `itemId` reservam a quantidade (`lote × quantidade`, ou kg de corte).
  - O consumo baixa a reserva.
  - Cancelar ou entregar a OS libera o que sobrou.

### Compras

**Requisições** — `GET /compras/requisicoes?status=` · `POST` (`{ itens: [{ itemId, quantidade }], osId?, observacao }`) · `POST /compras/requisicoes/gerar-ponto-pedido` (cria requisições para todos os itens abaixo do mínimo com `sugestaoDeCompra`, sem duplicar uma aberta).
- `status`: `ABERTA` · `EM_COTACAO` · `ATENDIDA` · `CANCELADA`.
- `origem`: `OS` · `PONTO_PEDIDO` · `MANUAL`.
- Pausar uma OS com `FALTA_PECA` e `itemId`/`quantidade` no corpo cria a requisição ligada à OS.

**Cotações**

| Método | Rota | Observação |
| --- | --- | --- |
| GET | `/compras/cotacoes` | `{ itens: [{ id, numero, status, fornecedores, respostas, pedidoId, criadoEm }] }`, da mais nova para a mais antiga |
| POST | `/compras/cotacoes` | `{ requisicaoIds, fornecedorIds }` |
| GET | `/compras/cotacoes/:id` | traz `respostas` e `comparativo` (saída de `compararCotacoes` por item) |
| POST | `/compras/cotacoes/:id/respostas` | `{ fornecedorId, itens: [{ itemId, precoUnitario }], frete, prazoDias }` |
| POST | `/compras/cotacoes/:id/escolher` | `{ fornecedorId, justificativa? }`. Escolher quem não está na posição 1 exige `justificativa` (422 `JUSTIFICATIVA_OBRIGATORIA`). Gera o pedido |

**Pedidos**

| Método | Rota | Observação |
| --- | --- | --- |
| GET | `/compras/pedidos?status=` | lista |
| POST | `/compras/pedidos` | pedido direto, sem cotação |
| GET | `/compras/pedidos/:id` | detalhe |
| POST | `/compras/pedidos/:id/aprovar` | `GESTOR`/`ADMIN` |
| POST | `/compras/pedidos/:id/cancelar` | |

- `status`: `AGUARDANDO_APROVACAO` · `APROVADO` · `PARCIAL` · `RECEBIDO` · `CANCELADO`.
- Pedido acima de `parametros.limiteAprovacaoCompra` (padrão R$ 5.000) nasce aguardando aprovação; abaixo, nasce aprovado.

**Recebimento** — `POST /compras/pedidos/:id/recebimentos` `{ localId, notaFiscal?, itens: [{ itemId, quantidade, precoUnitario, lote?: { codigo, certificado: { numero, corrida, norma } } }], observacao? }`.
- Entrada no estoque com `custoMedioAposEntrada`; atualiza o último custo e o último preço do fornecedor.
- Item rastreável sem certificado → 422 `CERTIFICADO_OBRIGATORIO`.
- Divergências: quantidade diferente do pendente, ou preço com variação acima de 2%. Ficam registradas no recebimento e alteram a avaliação do fornecedor (`avaliarFornecedor`, com `noPrazo` pela data prevista).
- Variação de preço acima de 5% marca `custoDesatualizado: true` nos orçamentos `RASCUNHO` que usam o item e gera alerta.
- Recebimento parcial deixa o pedido `PARCIAL`.
- Grava `contaPagar` (valor total, vencimento pela condição de pagamento, categoria de despesa do item).
- Sem pedido aprovado → 409 `PEDIDO_NAO_APROVADO`.

### Qualidade

**Planos de inspeção** — `GET /qualidade/planos` · `POST` · `GET|PATCH /qualidade/planos/:id`. O plano é versionado: um `PATCH` cria uma nova versão, e a OS guarda a versão usada.

```json
{ "id": "…", "nome": "Dimensional — bucha H7", "segmento": "USINAGEM", "versao": 2, "ativo": true, "exigeInspecao": true,
  "itens": [{ "id": "…", "descricao": "Furo Ø20 H7", "tipo": "DIMENSIONAL", "nominal": "20", "tolInferior": "0", "tolSuperior": "0.021", "unidade": "mm", "instrumento": "Súbito 18–35 mm" },
            { "id": "…", "descricao": "Acabamento sem rebarba", "tipo": "VISUAL" }] }
```

- `tipo` do item: `DIMENSIONAL` · `VISUAL` · `SOLDA` · `CHECK`.
- A OS ganha `planoInspecaoId` e `planoVersao`. Na conversão ou criação, vem do plano ativo do segmento; pode ser trocado por `PATCH`.

**Inspeção** — o `POST /ordens-servico/:id/inspecao` passa a receber `{ itens: [{ planoItemId?, descricao, medido?, conforme? }], inspetor, observacao, centroRetrabalhoId? }`.
- Para itens `DIMENSIONAL`, `conforme` é calculado com `avaliarMedicao` (`medido` é obrigatório).
- `aprovada` = todos conformes.
- Reprovação abre automaticamente uma não conformidade de origem `PROCESSO`, ligada à OS, ao centro e ao lote consumido, além do retrabalho que já existe.
- Plano com `exigeInspecao` impede concluir sem inspeção (já vale).

**Não conformidades**

| Método | Rota | Observação |
| --- | --- | --- |
| GET | `/qualidade/ncs?status=&origem=` | lista |
| POST | `/qualidade/ncs` | `{ origem: 'MATERIAL' \| 'PROCESSO' \| 'OPERADOR' \| 'PROJETO' \| 'FORNECEDOR', descricao, osId?, centroId?, loteId?, fornecedorId?, colaboradorId? }` |
| GET | `/qualidade/ncs/:id` | uma não conformidade, com os mesmos campos da lista |
| PATCH | `/qualidade/ncs/:id` | `{ causa, acaoCorretiva, responsavelId, prazo }` |
| POST | `/qualidade/ncs/:id/encerrar` | `{ eficaz }` |

- `status`: `ABERTA` · `EM_TRATAMENTO` (quando tem ação registrada) · `ENCERRADA`.
- Uma NC `ABERTA` (sem ação) ligada à OS bloqueia `entregar` → 409 `NC_ABERTA`.
- NC de origem `FORNECEDOR` ou `MATERIAL` com lote reduz a avaliação do fornecedor (`naoConforme`).
- Alerta de recorrência: 3 ou mais NCs em 90 dias no mesmo centro, operador ou fornecedor.

**Rastreabilidade** — `GET /qualidade/rastreabilidade?loteId=` → lote, certificado, fornecedor, recebimento e as OS que o consumiram (com cliente e entrega). `?osId=` faz o caminho inverso: os lotes consumidos pela OS.

**Garantia**

| Método | Rota | Observação |
| --- | --- | --- |
| POST | `/qualidade/garantias` | `{ osId, relato }`. Só para OS `ENTREGUE` dentro de `parametros.garantiaDias` (padrão 90) → senão 422 `FORA_DA_GARANTIA` |
| GET | `/qualidade/garantias` | lista |
| POST | `/qualidade/garantias/:id/decidir` | `{ procedente, analise }`. Procedente abre uma OS de garantia `EM_FILA` sem cobrança (`precoFinalLote` 0, `garantiaDeId`), com o roteiro copiado e o custo marcado como não-qualidade |

**Laudo** — `GET /ordens-servico/:id/laudo` → JSON com a OS, o cliente, a inspeção com as medições, os lotes, os certificados e o termo de garantia. A web imprime em HTML (`@media print`); PDF fica para depois.

**Painel** — ganha `suprimentos: { abaixoDoMinimo, valorEstoque, pedidosAguardando, recebimentosAtrasados }` e `qualidade: { ncsAbertas, custoNaoQualidadeMes, garantiasAbertas }`.

### Seed

- **Locais**: Almoxarifado, Matéria-prima, Peças, Ferramentaria.
- **Itens** (cerca de 12, com saldo e custo médio coerentes):
  - Barra de latão C360 Ø25 (kg, rastreável, R$ 42,00/kg, 4,17 kg/m);
  - aço SAE 1045 Ø45 (kg, rastreável);
  - chapa 3/16 (kg, abaixo do mínimo);
  - óleo de corte e pastilha CNMG (insumo / ferramenta geral);
  - kit relação CG 160 e filtro de óleo (peças de reposição, com margem);
  - alargador Ø20 H7 (ferramenta específica).
- **Fornecedores** (3, com avaliações diferentes):
  - Metais Joinville;
  - Aços Itajaí;
  - Moto Peças Sul.
- **Lotes**: um lote de latão com certificado (corrida 24-8812).
- **Bucha**: as linhas de material do ORC-121 e do OS-41 ligadas ao item de latão; o consumo de 80,00 já baixado do lote.
- **Compras**:
  - 1 requisição por ponto de pedido (chapa);
  - 1 cotação com 3 respostas;
  - 1 pedido aguardando aprovação (acima de R$ 5.000);
  - 1 pedido parcialmente recebido.
- **Qualidade**:
  - planos para usinagem (bucha H7) e oficina (checklist de saída);
  - 1 NC aberta;
  - 1 garantia em análise.
- **Números que não podem mudar**: 117,78/h, bucha R$ 793,27, OS-41 com 4,35 h e 11,3%.

## Financeiro (fase 1e)

Sem emissão fiscal. Os cálculos usam o `@promec/motor`:

- `interpretarCondicao` e `gerarParcelas` (parcelas em centavos exatos)
- `encargosDeAtraso` (multa 2% e juros 1% ao mês pró-rata, configuráveis em `parametros`)
- `projetarCaixa`
- `calcularDRE`
- `comissaoSobre`
- `desvioCustoFixo`

Os valores de título são sempre em centavos (`"264.43"`).

### Cadastros de apoio

- **Contas** — `GET|POST /financeiro/contas` · `PATCH /financeiro/contas/:id`.
  - Campos: `{ id, nome, tipo: 'BANCO' | 'CAIXA', banco?, agencia?, numero?, saldoInicial, dataSaldoInicial, saldoAtual, ativa }`.
  - O `saldoAtual` é calculado a partir do saldo inicial e das baixas e transferências.
- **Transferência** — `POST /financeiro/transferencias { origemId, destinoId, valor, data, observacao }`.
- **Centros de custo** — `GET|POST /financeiro/centros-custo` · `PATCH /:id`.
  - Campos: `{ id, nome, tipo: 'FIXO' | 'VARIAVEL', compoeCustoFixo, categoriaCustoFixo?, custoDiretoCentro: { centroTrabalhoId, componente: 'manutencao' | 'insumos' | 'energia' | 'outros' } | null, ativo }`.
  - `categoriaCustoFixo` usa as categorias do custo fixo.
  - O seed cria os centros de custo equivalentes às categorias do custo fixo e um de manutenção por máquina.
- **Parâmetros novos**:
  - `multaAtraso` (0.02)
  - `jurosMes` (0.01)
  - `diasBloqueioInadimplencia` (30)
  - `toleranciaCustoFixo` (0.1)
  - `condicaoPadrao` ("à vista")
- **Condição de pagamento**:
  - O cliente ganha `condicaoPagamento` e `limiteCredito`.
  - O orçamento ganha `condicaoPagamento` (texto livre validado por `interpretarCondicao`; inválido → 422 `CONDICAO_INVALIDA`) e `vendedorId` (padrão: quem criou).

### Títulos

Um só recurso para receber e pagar.

| Método | Rota | Observação |
| --- | --- | --- |
| GET | `/financeiro/titulos?tipo=RECEBER\|PAGAR&status=&vencimentoDe=&vencimentoAte=&competencia=&pessoaId=&q=` | `{ itens, total, totais: { aberto, vencido, pagoNoPeriodo } }` |
| POST | `/financeiro/titulos` | lançamento manual `{ tipo, pessoa: { clienteId? \| fornecedorId? \| nome? }, descricao, centroCustoId, competencia, valor, condicao?, dataBase?, vencimento?, documentoFiscal?, observacao? }`. `centroCustoId` é obrigatório. Com `condicao`, gera as parcelas (um título por parcela, `parcela: "1/3"`, `grupoId` comum) |
| GET | `/financeiro/titulos/:id` | detalhe com `baixas`, `historico`, `encargosHoje` (o que cobrar se baixar hoje) e a origem |
| PATCH | `/financeiro/titulos/:id` | vencimento, competência, centro de custo, documento fiscal, observação; só em aberto |
| POST | `/financeiro/titulos/:id/baixas` | `{ data, valor, contaId, multa?, juros?, desconto?, observacao? }`. Sem multa e juros informados, usa `encargosDeAtraso`. Valor menor que o devido deixa `PARCIAL`. Responde o título |
| POST | `/financeiro/baixas-lote` | `{ tituloIds, data, contaId }`: baixa total de cada um, com encargos calculados |
| POST | `/financeiro/titulos/:id/baixas/:baixaId/estornar` | `{ motivo }`; `GESTOR`/`ADMIN`; auditado; estorna também a comissão gerada |
| POST | `/financeiro/titulos/:id/renegociar` | `{ condicao, dataBase, valor? }`: o título fica `RENEGOCIADO` e o saldo vira novas parcelas ligadas a ele |
| POST | `/financeiro/titulos/:id/cancelar` | `{ motivo }`; só sem baixa |

Item de título:

```json
{ "id": "…", "numero": "CR-2026-00012", "tipo": "RECEBER", "pessoa": { "tipo": "CLIENTE", "id": "…", "nome": "Metalúrgica Vale" },
  "descricao": "OS-2026-00037 · parcela 1/3", "parcela": "1/3", "grupoId": "…",
  "centroCusto": { "id": "…", "nome": "Receita de serviços" }, "compoeCustoFixo": false, "custoDiretoCentro": null,
  "competencia": "2026-10", "emissao": "2026-10-20", "vencimento": "2026-11-19", "valor": "264.43", "valorPago": "0.00",
  "saldo": "264.43", "status": "ABERTO", "diasAtraso": 0, "origem": { "tipo": "OS", "id": "…", "numero": "OS-2026-00037" },
  "documentoFiscal": null }
```

- `status`: `ABERTO` · `PARCIAL` · `PAGO` · `CANCELADO` · `RENEGOCIADO`.
- `vencido` é derivado (`diasAtraso > 0` e saldo > 0) e vale também como filtro.
- `numero`: `CR-` para receber e `CP-` para pagar.

### Geração automática

- **Entrega da OS** → títulos a receber com a condição do orçamento (senão a do cliente, senão `condicaoPadrao`) sobre `precoFinalLote`, competência do mês da entrega, centro de custo "Receita de serviços".
  - OS de garantia com preço 0 não gera título.
  - Entrega de OS com cliente bloqueado continua permitida.
- **Recebimento de compra** → título a pagar a partir do `contaPagar` (centro de custo pela categoria do item).
  - Os `contaPagar` que já existem no seed viram títulos.
- **Recorrências** — `GET|POST /financeiro/recorrencias` · `PATCH /:id`.
  - Campos: `{ descricao, fornecedorId?, centroCustoId, valor, diaVencimento, inicio, fim?, ativa }`.
  - `POST /financeiro/recorrencias/gerar { competencia }` cria os títulos do mês sem duplicar.
  - Recorrência com `compoeCustoFixo` conta na competência mesmo antes do pagamento.
- **Rotina diária** — `POST /financeiro/rotina` (idempotente; também roda na primeira leitura do painel no dia):
  - gera as recorrências do mês corrente;
  - bloqueia clientes com título vencido há mais de `diasBloqueioInadimplencia` (`status: 'BLOQUEADO'`, `bloqueioAutomatico: true`);
  - devolve `{ recorrenciasGeradas, clientesBloqueados, alertas }`.
  - A liberação pelo gerente é o `PATCH /clientes/:id { status: 'ATIVO' }`, que grava quem liberou e até quando: `{ liberadoAte }`, padrão 7 dias.

### Comissões

- **Geração**: a baixa de um título a receber com origem em OS gera `Comissao { vendedorId, tituloId, baixaId, base, percentual, valor }`, com o percentual de comissão do orçamento e `comissaoSobre`.
- **Consulta**: `GET /financeiro/comissoes?competencia=2026-10` → `{ vendedores: [{ vendedor, base, valor, itens }], total, fechada }`.
- **Fechamento**: `POST /financeiro/comissoes/fechar { competencia }` (`GESTOR`/`ADMIN`) cria um título a pagar por vendedor (centro de custo "Comissões") e trava a competência.

### Fluxo de caixa, DRE e ponte com o custo

| Método | Rota | Observação |
| --- | --- | --- |
| GET | `/financeiro/fluxo?ate=2027-01-31&agrupamento=semana` | `projetarCaixa` com o saldo das contas e o previsto (veja a lista abaixo) → `{ saldoAtual, pontos: PontoCaixa[], realizado: [{ inicio, entradas, saidas }], menorSaldo: { inicio, valor } }` |
| GET | `/financeiro/dre?competencia=2026-10&segmento=` | `calcularDRE` (veja a lista abaixo) → `ResultadoDRE` + `comparativo` com a competência anterior |
| GET | `/financeiro/custo-fixo-realizado?competencia=` | `{ competencia, realizado, porCategoria, tabela: { versao, custoFixo }, desvio, acimaDaTolerancia }`. O realizado são os títulos a pagar com `compoeCustoFixo` da competência (pagos ou não) |
| POST | `/custo-fixo/importar-financeiro` | `{ competencia }`: substitui os lançamentos do custo fixo da competência pelo realizado por categoria. Só para competência sem Tabela de Custos vigente, senão 409 `TABELA_VIGENTE`. Responde a competência |
| GET | `/centros-trabalho/:id/historico-custos?meses=6` | gastos diretos (títulos com `custoDiretoCentro` + consumo de insumos do estoque) por mês e componente, com a média proposta |

- **Previsto no fluxo** inclui:
  - títulos em aberto (pelo saldo);
  - orçamentos `APROVADO` e OS não entregues (parcelas projetadas a partir do prazo e da condição);
  - recorrências futuras ainda não geradas.
- **DRE**:
  - Receita: títulos a receber de OS com competência no mês. A divisão entre serviços e peças segue a participação das peças de reposição no custo orçado da OS.
  - Custos variáveis: das OS entregues no mês (material e terceiros reais, impostos e comissão pelo percentual do orçamento sobre o preço, não-qualidade).
  - Custo fixo: o realizado da competência.
  - O filtro `segmento` aplica-se a receita e variáveis; o custo fixo é rateado pela receita.

### Painel

`GET /painel` ganha:

```json
"financeiro": { "saldoContas": "…", "receberVencido": "…", "receberHoje": "…", "pagar7dias": "…",
                "caixa30": "…", "caixa60": "…", "caixa90": "…", "menorSaldo": { "inicio": "…", "valor": "…" },
                "custoFixoDesvio": "…", "clientesBloqueados": n }
```

Também ganha alertas de título vencido, de caixa negativo previsto e de custo fixo acima da tolerância.

### Seed

- **Contas**: Banco do Brasil e Caixa da oficina, com saldos coerentes.
- **Centros de custo**: os das categorias do custo fixo, receita, comissões e matéria-prima.
- **Recorrências** que somam o custo fixo de 2026-10 de R$ 22.000: aluguel, contabilidade, sistemas, seguros, pró-labore, pessoal administrativo e o resto.
  - A Tabela de Custos não pode mudar.
  - Os títulos de outubro devem ser gerados e quase todos pagos.
- **OS-2026-00037** (entregue) com 3 parcelas (30/60/90):
  - uma vencida há mais de 30 dias num cliente de teste, para mostrar o bloqueio automático; ou um título avulso vencido de outro cliente.
- **Mais títulos**:
  - recebimentos da semana;
  - um título a pagar do PC-2 parcialmente recebido;
  - pagamentos de setembro para a DRE e o comparativo;
  - comissões de outubro de Paulo (3%).
- **Números que não podem mudar**: 117,78/h, bucha R$ 793,27, OS-41 com 4,35 h e 11,3%.

## Usuários e permissões, CRM e portal do cliente (fase 1g)

### Usuários, perfis e permissões

O controle de acesso passa a ser por perfil e permissão, sem papel fixo. Toda checagem é feita no backend.

| Método | Rota | Observação |
| --- | --- | --- |
| GET | `/usuarios?q=&ativo=` | `{ itens: [{ id, nome, email, perfil: { id, nome }, ativo, ultimoAcesso, colaboradorId }], total }` |
| POST | `/usuarios` | `{ nome, email, perfilId, colaboradorId? }`. Gera uma senha provisória mostrada uma única vez (`senhaProvisoria`). No primeiro login, `trocarSenha: true` |
| GET | `/usuarios/:id` | detalhe |
| PATCH | `/usuarios/:id` | `{ nome?, perfilId?, ativo? }` |
| POST | `/usuarios/:id/redefinir-senha` | nova senha provisória |
| GET | `/usuarios/opcoes` | `[{ id, nome }]` de usuários ativos, sem exigir permissão de administração (para vendedor, responsável de NC etc.) |
| POST | `/auth/trocar-senha` | `{ senhaAtual, novaSenha }`. Mínimo 10 caracteres, com número, maiúscula e minúscula → 422 `SENHA_FRACA` |
| GET | `/perfis` | `[{ id, nome, padrao, permissoes: string[], usuarios: n }]` |
| POST | `/perfis` | cria perfil |
| PATCH | `/perfis/:id` | perfis padrão não mudam de nome |
| GET | `/permissoes` | catálogo `[{ chave, modulo, descricao, sensivel }]` |

- **Formato das chaves**: `<modulo>.visualizar` e `<modulo>.gerenciar`. Gerenciar inclui visualizar.
- **Módulos**:
  - `painel`
  - `orcamentos`
  - `os`
  - `planejamento`
  - `agenda`
  - `operador`
  - `custos`
  - `cadastros`
  - `estoque`
  - `compras`
  - `qualidade`
  - `financeiro`
  - `crm`
  - `usuarios`
  - `configuracoes`
- **Permissões sensíveis**:
  - `custo.ver_custo_hora`
  - `orcamento.editar_margem`
  - `orcamento.aprovar_desconto`
  - `custo.publicar_tabela`
  - `os.cancelar`
  - `financeiro.estornar`
  - `compras.aprovar_pedido`
- **Perfis padrão do seed**:
  - Administrador (tudo)
  - Gerente (tudo menos `usuarios.gerenciar`)
  - Orçamentista
  - Produção/Técnico
  - Compras
  - Financeiro
  - Recepção
- **Migração dos papéis antigos**: `ADMIN` vira Administrador, `GESTOR` vira Gerente, `ORCAMENTISTA` vira Orçamentista e `OPERADOR` vira Produção/Técnico.
- **Retrocompatibilidade**: `GET /auth/me` passa a trazer `perfil` e `permissoes`. Mantém `papel`, derivado do perfil.
- **Respostas**:
  - Sem permissão → 403 `SEM_PERMISSAO`, com `detalhes.permissao`.
  - Sem `custo.ver_custo_hora`, os campos de custo-hora vêm `null` e a resposta traz `mascarado: true`. Isso vale para tabelas de custos, `custoHoraVigente` dos centros, `custoHora` e `rateioHora` das linhas e operações e a `explicacao` de custo-hora. Preço e margem do orçamento continuam visíveis para quem tem `orcamentos.visualizar`.
- **Auditoria**: `GET /auditoria?entidade=&entidadeId=&usuarioId=&de=&ate=` → `{ itens: [{ data, usuario, entidade, entidadeId, acao, antes, depois }], total }`.
  - Registra criar, alterar, excluir e ações de estado em custos, orçamentos, OS, estoque, financeiro, usuários e perfis.
  - Pode reaproveitar os históricos que já existem.
- **Notificações in-app**:
  - `GET /notificacoes?naoLidas=true` → `{ itens: [{ id, tipo: 'INFO' | 'ATENCAO' | 'ERRO' | 'SUCESSO', titulo, mensagem, link, lida, data }], naoLidas }`.
  - `POST /notificacoes/:id/ler`.
  - `POST /notificacoes/ler-todas`.
  - Geradas pelos eventos:
    - orçamento aprovado no portal
    - OS parada há mais de 4 h
    - estouro de horas
    - estoque abaixo do mínimo
    - título vencido
    - Tabela de Custos desatualizada
    - pedido de ajuste no portal
    - margem a liberar
  - O alvo são os usuários com permissão no módulo.

### CRM

**Oportunidades**

| Método | Rota | Observação |
| --- | --- | --- |
| GET | `/crm/oportunidades?etapa=&responsavelId=&q=` | `{ itens: [{ id, titulo, cliente: { id, nome } \| null, contato, origem, etapa, valorEstimado, responsavel, orcamentoId, proximaAtividade, atualizadoEm }], total, funil: { LEAD: { quantidade, valor }, … } }` |
| POST | `/crm/oportunidades` | cria |
| GET | `/crm/oportunidades/:id` | uma oportunidade, com os mesmos campos da lista |
| PATCH | `/crm/oportunidades/:id` | edita |
| POST | `/crm/oportunidades/:id/mover` | `{ etapa }` |
| POST | `/crm/oportunidades/:id/perder` | `{ motivo, concorrente?, precoAceito?, observacao? }` |

- `etapa`: `LEAD` · `CONTATO` · `ORCAMENTO_ENVIADO` · `NEGOCIACAO` · `GANHO` · `PERDIDO`.
- `origem`: `INDICACAO` · `SITE` · `WHATSAPP` · `TELEFONE` · `VISITA` · `RECORRENTE` · `OUTRO`.
- `motivo`: `PRECO` · `PRAZO` · `CONCORRENTE` · `DESISTENCIA` · `OUTRO`. Quando for `PRECO`, `precoAceito` é obrigatório → 422 `PRECO_ACEITO_OBRIGATORIO`.
- **Integração com o orçamento**:
  - Enviar o orçamento cria a oportunidade (ou atualiza a que já existe para aquele cliente e orçamento) na etapa `ORCAMENTO_ENVIADO`.
  - Negociar move para `NEGOCIACAO`.
  - Aprovar move para `GANHO`.
  - Recusar move para `PERDIDO`. O `POST /orcamentos/:id/recusar` passa a aceitar `{ motivo, concorrente?, precoAceito?, observacao }`, com as mesmas regras.

**Atividades**

| Método | Rota | Observação |
| --- | --- | --- |
| GET | `/crm/atividades?responsavelId=&de=&ate=&pendentes=true` | lista |
| POST | `/crm/atividades` | `{ tipo: 'LIGACAO' \| 'VISITA' \| 'MENSAGEM' \| 'EMAIL' \| 'TAREFA', assunto, data, clienteId?, oportunidadeId?, orcamentoId?, responsavelId, observacao? }` |
| PATCH | `/crm/atividades/:id` | edita |
| POST | `/crm/atividades/:id/concluir` | `{ resultado, proximoPasso?: { tipo, data, assunto } }` cria a próxima atividade |

**Automação**: a rotina diária cria uma atividade de follow-up para o vendedor em dois casos:
- orçamento `ENVIADO` sem resposta há 3 dias;
- orçamento que vence em 2 dias.

Não duplica atividades.

**Ficha 360°** — `GET /clientes/:id/ficha` → `{ cliente, resumo: { orcamentos, taxaConversao, valorAprovado12m, margemMedia, ticketMedio, ultimaInteracao }, orcamentos, os, titulos: { abertos, vencidos }, veiculos (placas das OS de oficina), ncs, garantias, atividades, oportunidades, mensagens }`.

**Indicadores**: `GET /crm/indicadores?meses=6` → taxa de conversão por vendedor e por segmento, motivos de perda (quantidade e valor), média de `precoAceito` ÷ preço ofertado, ciclo médio em dias.

### Portal do cliente

O portal fica em rotas públicas, sem login, sob `/portal`. O acesso é por token assinado com expiração (padrão: validade do orçamento + 30 dias; OS: até 90 dias depois da entrega).
- O token só dá acesso ao recurso a que se refere.
- Há rate limit por IP: 30 req/min → 429 `MUITAS_TENTATIVAS`.
- Token inválido ou vencido → 401 `LINK_INVALIDO`, com mensagem para pedir um novo link.

| Método | Rota | Observação |
| --- | --- | --- |
| POST | `/orcamentos/:id/link-portal` | interno; gera ou renova o link → `{ url, expiraEm, whatsapp: "https://wa.me/55…?text=…", email: { assunto, corpo } }` com texto na voz do produto. Grava a mensagem no histórico do cliente |
| POST | `/ordens-servico/:id/link-portal` | interno; idem para acompanhar a OS |
| GET | `/portal/orcamento/:token` | ver o orçamento |
| POST | `/portal/orcamento/:token/aprovar` | aceite digital |
| POST | `/portal/orcamento/:token/ajuste` | pedido de ajuste |
| GET | `/portal/os/:token` | acompanhar a OS |
| POST | `/portal/os/:token/avaliacao` | NPS |

**`GET /portal/orcamento/:token`** traz só o que o cliente pode ver:
- empresa (nome, logo, telefone);
- número e título;
- cliente e contato;
- objeto (desenho e revisão, material, ou placa e veículo);
- lote;
- `precoFinalLote`, `precoFinalUnitario`, desconto em R$ e %;
- resumo da composição em 3 grupos com valores de venda proporcionais ao preço final: material e peças, mão de obra e máquina (operações, mão de obra e setup), terceiros e frete;
- curva de lote (10/50/100, com o mesmo desconto);
- prazo prometido, condição de pagamento, validade e dias restantes;
- vendedor (nome e telefone);
- status.

Nunca expõe custo, custo-hora, margem, impostos ou a explicação interna.

**`POST /portal/orcamento/:token/aprovar`** recebe `{ nome, aceite: true }` e grava o aceite: nome, IP, user-agent e data/hora.
- Depois aprova o orçamento: reserva capacidade, converte em OS automaticamente e notifica o vendedor.
- Responde `{ os: { numero, prazo }, aceite }`.
- Orçamento vencido → 409 `ORCAMENTO_VENCIDO`.
- Orçamento já aprovado → 409 `JA_APROVADO`, com os dados do aceite.
- Margem que exige liberação e não foi liberada → o envio já é bloqueado; aqui nunca acontece.

**`POST /portal/orcamento/:token/ajuste`** recebe `{ nome, mensagem }`.
- Move o orçamento para `EM_NEGOCIACAO`.
- Cria uma atividade para o vendedor.
- Gera uma notificação.

**`GET /portal/os/:token`** traz:
- status em linguagem simples;
- etapas (aprovado → material separado → na máquina → inspeção → pronto / entregue), com datas;
- peças prontas / lote;
- prazo e se está no prazo;
- responsável (primeiro nome e função);
- títulos da OS (número, vencimento, valor, status), sem dados bancários;
- laudo disponível quando entregue.

**`POST /portal/os/:token/avaliacao`** recebe `{ nota: 0..10, comentario? }`. Só depois da entrega, uma vez por OS.

**NPS** aparece na ficha do cliente e em `GET /crm/indicadores` (`nps`: promotores − detratores, em %).

### Seed

- **Perfis padrão** e usuários:
  - Marina (Gerente)
  - Paulo (Orçamentista)
  - **Carla Mendes** (Financeiro), `carla@usinagemjoinville.com.br`
  - **Ricardo Lima** (Produção/Técnico, ligado ao colaborador)

  Todos com a senha `SEED_SENHA`.
- **Oportunidades** em todas as etapas, incluindo:
  - 2 perdidas, uma por preço com `precoAceito`;
  - atividades pendentes para Paulo.
- **Links de portal** válidos:
  - para o ORC-2026-00128;
  - para a OS-2026-00041;
  - uma avaliação NPS na OS-37.
- **Notificações** variadas, não lidas, para Marina.
- **Números que não podem mudar**: 117,78/h, bucha R$ 793,27, OS-41 com 4,35 h e 11,3%.

## Manutenção de ativos e RH operacional (fase 1h)

Os cálculos usam o `@promec/motor`: `mediaMovel`, `indicadoresManutencao`, `situacaoPreventiva`, `compararSubstituicao`, `disponibilidadeNoMes`, `custoColaborador`, `produtividade`, `fatorPresenca`, e o `planejar`, que ganhou `reducoes` por dia no calendário do centro.

Princípios do módulo:
- Custo de manutenção é sempre custo direto do centro, nunca custo fixo.
- Planejamento e Motor de Custos leem a mesma disponibilidade.

### Manutenção

**Planos** — `GET|POST /manutencao/planos` · `PATCH /manutencao/planos/:id`.

```json
{ "id": "…", "centroId": "…", "centroNome": "Torno CNC de entrada", "nome": "Preventiva 500 h — lubrificação e folgas",
  "tipo": "HORAS", "intervaloHoras": "500", "intervaloDias": null, "duracaoHoras": "4",
  "checklist": ["Trocar óleo do cabeçote", "Verificar folga do carro", "Limpar barramento"],
  "ultimaExecucao": "2026-08-12", "horasDesdeUltima": "352.5", "ativo": true,
  "situacao": { "situacao": "ok", "falta": "147.5", "proximaData": null, "progresso": "0.705" } }
```

- `tipo` é `HORAS` ou `CALENDARIO`.
- `horasDesdeUltima` é a soma das horas apontadas nas OS do centro desde a última execução. É o contador de uso, e zera quando o plano é executado.

**Ordens de manutenção**

| Método | Rota | Observação |
| --- | --- | --- |
| GET | `/manutencao/ordens?status=&centroId=&tipo=` | lista |
| POST | `/manutencao/ordens` | cria |
| GET | `/manutencao/ordens/:id` | detalhe |
| PATCH | `/manutencao/ordens/:id` | altera |
| POST | `/manutencao/ordens/:id/iniciar` | |
| POST | `/manutencao/ordens/:id/concluir` | `{ checklist: [{ item, ok }], observacao, horasParado }` |
| POST | `/manutencao/ordens/:id/cancelar` | `{ motivo }` |

```json
{ "id": "…", "numero": "OM-2026-00007", "centroId": "…", "tipo": "PREVENTIVA", "origem": "PLANO", "planoId": "…",
  "execucao": "INTERNA", "fornecedorId": null, "descricao": "…", "prevista": "2026-10-27", "inicio": null, "fim": null,
  "status": "ABERTA", "bloqueiaAgenda": true,
  "custos": [{ "id": "…", "tipo": "PECA", "descricao": "…", "itemId": "…", "quantidade": "1", "valor": "180.00" },
             { "tipo": "MAO_DE_OBRA", "colaboradorId": "…", "horas": "4", "valor": "149.09" },
             { "tipo": "TERCEIRO", "fornecedorId": "…", "valor": "650.00" }],
  "custoTotal": "979.09", "horasParado": null, "osAfetadas": [{ "id": "…", "numero": "OS-2026-00041" }] }
```

- **Valores aceitos**:
  - `tipo`: `PREVENTIVA` · `CORRETIVA`
  - `execucao`: `INTERNA` · `EXTERNA`
  - `status`: `ABERTA` · `EM_EXECUCAO` · `CONCLUIDA` · `CANCELADA`
- **Custos da ordem** — `POST /manutencao/ordens/:id/custos` · `DELETE /manutencao/ordens/:id/custos/:custoId`.
  - `PECA` baixa do estoque ao custo médio (`SAIDA_CENTRO`).
  - `MAO_DE_OBRA` usa o custo-hora do colaborador (`custoColaborador`).
  - `TERCEIRO` com fornecedor gera título a pagar.
  - Todos lançam custo direto do centro no componente `manutencao`, e aparecem em `/centros-trabalho/:id/historico-custos`.
- **Corretiva** (quebra) — `POST /manutencao/quebras { centroId, descricao, inicio }` cria a ordem corretiva já `EM_EXECUCAO` e uma `ParadaCentro` aberta desde `inicio`. Também registra uma ocorrência `QUEBRA` nas OS com apontamento aberto ou operação em andamento naquele centro: pausa a OS com motivo `QUEBRA`, notifica e lista em `osAfetadas`. Ao concluir, a parada fecha em `fim` e `horasParado` é gravado.
- **Preventiva**: a ordem `bloqueiaAgenda` cria a `ParadaCentro` do dia previsto.
  - A rotina diária gera a ordem quando o plano fica `proxima` ou `vencida`, sem duplicar a ordem aberta.
  - A data `prevista` é sugerida com `planejar`: o dia útil de menor carga do centro nos próximos 10 dias.
  - Concluir uma ordem de plano grava `ultimaExecucao` e zera o contador.

**Indicadores** — `GET /manutencao/indicadores?centroId=&meses=6` devolve, por centro:
- `indicadoresManutencao` (MTBF, MTTR, disponibilidade, custo por hora produzida);
- custo de manutenção por mês;
- `mediaMovel` de 6 e 12 meses;
- valor no cadastro do centro e diferença;
- alerta quando o custo médio passa em mais de 30% a média da categoria (mesmo `tipo`), com `compararSubstituicao` contra um ativo novo de mesmo valor.

**Proposta ao Motor de Custos** — `GET /manutencao/proposta?competencia=` devolve, por centro, a manutenção média proposta e as horas disponíveis reais (veja RH).
- `POST /manutencao/proposta/aceitar { centros: [{ centroId, manutencao?, horasExpediente? }] }`: atualiza o cadastro do centro, o que já marca a Tabela vigente como desatualizada.
- Exige `custos.gerenciar`.

### RH operacional

**Colaborador** — passa a ter:
- `encargosPercentual` (opcional), `jornadaHoras`, `turno`, `diasSemana`;
- `custoMensal` e `custoHora` calculados por `custoColaborador` com as horas disponíveis do mês corrente;
- `parametros.encargosPorVinculo` com padrão `{ "CLT": "0.64", "HORISTA": "0.64", "PJ": "0", "SOCIO": "0" }`, usado quando `encargos` não vem em valor.
- O seed mantém 5.000 + 3.200 nos operadores. Os números canônicos não mudam.

**Ausências** — `GET /rh/ausencias?colaboradorId=&de=&ate=` · `POST /rh/ausencias` · `PATCH|DELETE /rh/ausencias/:id`.
- Campos: `{ colaboradorId, tipo: 'FERIAS' | 'AFASTAMENTO' | 'TREINAMENTO' | 'FALTA' | 'FOLGA', inicio, fim, observacao }`.
- Sobreposição com outra ausência do mesmo colaborador → 409 `AUSENCIA_SOBREPOSTA`.
- **Efeito no planejamento e na agenda**: nos dias úteis ausentes, cada centro em que o colaborador está alocado recebe `reducoes` com `fatorPresenca` (alocação dos presentes ÷ total).
  - A agenda da oficina recusa o mecânico ausente → 422 `COLABORADOR_AUSENTE`.
  - O apontamento recusa operador ausente no dia → 422 `COLABORADOR_AUSENTE`.

**Habilitações** — `GET /rh/habilitacoes?vencendo=30` · `POST /rh/habilitacoes` · `PATCH|DELETE /rh/habilitacoes/:id`.
- Campos: `{ colaboradorId, centroId, descricao: "Certificação de solda MIG", emissao, validade, documento? }`.
- Matriz: `GET /rh/habilitacoes/matriz` → `{ colaboradores, centros, celulas: [{ colaboradorId, centroId, alocacao, habilitacao: { validade, situacao: 'ok' | 'vencendo' | 'vencida' } | null }] }`.
- **Regras**:
  - Alocação num centro exige habilitação válida no centro → senão 422 `SEM_HABILITACAO`.
  - Quando a habilitação vence, o apontamento e a agenda recusam o colaborador → 422 `HABILITACAO_VENCIDA`.
  - Para não quebrar os dados atuais, o seed cria habilitações válidas para todos os pares já alocados.

**Disponibilidade** — `GET /rh/disponibilidade?competencia=2026-11`.
- Por colaborador: `{ jornada, diasUteis, diasAusente, horasDisponiveis, ausencias }`, de `disponibilidadeNoMes` com os feriados do tenant.
- Por centro: `{ horasExpedienteCadastro, horasDisponiveisReais }`. As horas reais são a soma das horas dos operadores × alocação; centros sem operador usam o cadastro.

**Produtividade** — `GET /rh/produtividade?meses=3`, por colaborador e por centro:
- horas apontadas, horas disponíveis, `produtividade` (fração por mês e `recalibrar`);
- refugo e retrabalho do período.
- Quando `recalibrar`, notifica `custos.gerenciar`.

**Comissões e variáveis**: a ficha do colaborador ligado a um usuário vendedor mostra as comissões do Financeiro (somente leitura).

### Permissões

- Módulos novos: `manutencao` e `rh`.
- Sensível nova: `rh.ver_salario`. Sem ela, salário, encargos, benefícios e custo do colaborador vêm `null` com `mascarado: true`.
- Perfis padrão:
  - Gerente e Administrador: tudo.
  - Produção/Técnico: `manutencao.gerenciar` e `rh.visualizar`, sem salário.
  - Financeiro: `rh.visualizar` + `rh.ver_salario`.

### Painel

`GET /painel` ganha `manutencao: { preventivasProximas, ordensAbertas, centrosParados, disponibilidadeMedia }` e `rh: { ausentesHoje, habilitacoesVencendo }`, com alertas.

### Seed

**Manutenção**:
- Planos:
  - Torno: preventiva de 500 h, em 352,5 h.
  - Fresa: calendário de 90 dias, `proxima`.
  - Box 3: elevador, inspeção a cada 30 dias.
- Uma ordem preventiva aberta para a Fresa.
- Uma corretiva concluída no Torno em setembro: R$ 979,09, com 6 h paradas.
- Histórico de custos de 6 meses, coerente com 700/mês no Torno.

**RH**:
- Férias do Anderson (CU-02) na segunda semana de novembro. O planejamento mostra a queda de capacidade.
- Um treinamento do Jonas.
- Habilitações:
  - para todos os pares alocados;
  - a "Certificação NR-12" do Diego vencendo em 20 dias;
  - uma vencida de um colaborador sem alocação.

**Números que não podem mudar**: 117,78/h, bucha R$ 793,27, OS-41 com 4,35 h e 11,3%.

## BI e indicadores (fase 1i)

Os cálculos usam o `@promec/motor`: `margemReal`, `desvio`, `agruparOS`, `indicadoresCentro`, `horasParaEquilibrio`, `conversaoPorFaixa`, `giroEstoque`, `inadimplencia`, `curvaAprendizado` e `alertasGestao`, junto com `calcularDRE`, `curvaABC` e `calcularCustoReal`, que já existiam.

### Modelos de leitura

Os painéis **nunca leem as tabelas transacionais em tempo real**. Eles leem fatos materializados por tenant, refeitos de forma idempotente:

- **`FatoOS`**: uma linha por OS `CONCLUIDA` ou `ENTREGUE`. Campos:
  - identificação: competência (mês da conclusão), cliente, segmento, orçamentista (vendedor), centro principal;
  - preço e custos: preço final, custo orçado, custo real com a versão da tabela do orçamento e `custoRealVigente` (as mesmas horas e materiais reavaliados com o custo-hora da tabela vigente);
  - horas e material: orçado e real;
  - margens: orçada, real e real na vigente;
  - qualidade e prazo: `noPrazo` (entrega ≤ prazo), não-qualidade (retrabalho e garantia procedente);
  - `tabelaVersao`.
- **`FatoOperacao`**: uma linha por operação concluída, com operação (descrição normalizada), centro, operador, data, horas orçadas e reais. Alimenta o desvio de horas e a curva de aprendizado.
- **`FatoCentroMes`**: uma linha por centro e competência.
  - horas disponíveis (RH e calendário) e horas apontadas;
  - custo do mês: mão de obra alocada, manutenção real, insumos consumidos, energia e depreciação do cadastro, e o rateio do custo fixo realizado pelo peso da tabela;
  - custo-hora tabelado da versão vigente na competência;
  - custo de manutenção, refugo e retrabalho.
- **`FatoComercialMes`**: orçamentos enviados, aprovados e recusados, com valor, faixa, motivo de perda, vendedor e segmento.

**Atualização**:
- `POST /bi/atualizar { desde?: 'AAAA-MM' }` refaz os fatos (padrão: últimos 13 meses). Exige `bi.gerenciar` e responde `{ fatos: { os, operacoes, centroMes, comercial }, atualizadoEm }`.
- Também roda por evento: entrega ou conclusão de OS refaz o fato daquela OS.
- Roda ainda na rotina diária, para o mês corrente.
- Toda resposta de BI traz `atualizadoEm`.

### Rotas

Todas exigem `bi.visualizar`. Filtros comuns: `de` e `ate` (competências, padrão últimos 6 meses), `segmento` e `base` (`'original'` usa a versão da tabela da época, `'vigente'` reavalia com a vigente).

| Rota | Resposta |
| --- | --- |
| `GET /bi/gestao` | `{ margemRealMes, margemRealSerie: [{ competencia, margem, receita }], dre: ResultadoDRE (mês corrente), pontoEquilibrio, horasParaEquilibrio, horasVendidas, ocupacao: [{ centro, ocupacao }], caixa: { saldo, caixa30, caixa60, caixa90 }, alertas: AlertaGestao[] }` |
| `GET /bi/orcamentos` | `{ porOrcamentista: GrupoBI[], porCentro: [{ centro, desvioHoras, operacoes }], porOperacao: [{ operacao, centro, execucoes, desvioHoras, curva: curvaAprendizado }], piores: [OS com maior desvio de margem], recalibracoes: [{ operacao, tempoPadrao, mediaReal, sugestao }] }` |
| `GET /bi/producao` | `{ osPorStatus, atrasadas, pontualidade, paradasPorMotivo: [{ motivo, horas, ocorrencias }], retrabalhoPorCentro, retrabalhoPorOperador, naoQualidadeSerie }` |
| `GET /bi/comercial` | `{ funil, conversaoPorFaixa, conversaoPorVendedor, motivosPerda, rentabilidadeClientes: GrupoBI[] (top 20 por receita), rentabilidadeSegmento: GrupoBI[], inadimplencia, nps }` |
| `GET /bi/custos` | `{ centros: [{ centro, composicaoHora (vigente), serie: indicadoresCentro[], desvioCustoHora }], variacaoVersoes: [{ competencia, versao, centro, cheioHora, variacao }], abc: curvaABC, giro: [{ item, giro, diasParado }] }` |
| `GET /bi/os/:id` | o fato da OS com orçado × real × vigente, para o detalhe "Essa OS deu lucro?" |

`recalibracoes` sugere novo tempo padrão quando a média real das últimas 5 execuções desvia mais de 15% do padrão.

### Relatório mensal

- `GET /bi/relatorio-mensal?competencia=` → `{ competencia, indicadores: [10 principais com valor, variação e situação], recalibracoesPendentes, texto }`. O `texto` vem em pt-BR, na voz do produto.
- O envio por e-mail fica para quando houver integração de e-mail.
- Uma notificação in-app avisa o gestor no dia 1.

### Permissões e alertas

- O módulo `bi` é novo.
- Perfis com acesso:
  - Administrador e Gerente: tudo.
  - Financeiro: `bi.visualizar`.
  - Orçamentista: `bi.visualizar` e `custo.ver_custo_hora` (precisa do custo-hora para orçar, então vê as séries de custo-hora).
  - Perfil com `bi.visualizar` e sem `custo.ver_custo_hora`: as séries de custo-hora vêm mascaradas.
- Os alertas de gestão viram notificações para `bi.visualizar`, sem duplicar no mesmo mês.

### Seed

- **Histórico**: 6 meses de histórico coerente (maio a outubro de 2026). São cerca de 30 OS concluídas ou entregues em clientes e segmentos diferentes, com operações e apontamentos.
- **Margens e desvios**:
  - a maioria perto do alvo;
  - um cliente pouco rentável;
  - um orçamentista com desvio maior;
  - uma operação ("Furação Ø20") cujo tempo real caiu ao longo dos meses (curva de aprendizado);
  - o Centro de usinagem 02 com ocupação abaixo de 60% em setembro e outubro (alerta de ociosidade).
- **Restrições**: tudo restrito ao tenant de demonstração e restaurado pelo seed. Os números canônicos não mudam: 117,78/h, bucha R$ 793,27, OS-41 com 4,35 h e 11,3%, numeração de ORC 128 e OS 41.
- **Numeração das OS históricas**: como as OS 37 a 41 já existem, as históricas usam números menores (OS-2026-00001 a 00036) ou de 2025.
- **Atualização**: o seed termina chamando a atualização dos fatos.
