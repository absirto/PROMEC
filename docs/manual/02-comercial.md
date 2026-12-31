# Comercial

Para orçamentistas, donos, recepção e quem fala com o cliente.

Criar e salvar orçamentos, oportunidades e clientes é para quem tem permissão de gerenciar cada uma dessas áreas. Nos perfis padrão: Administrador, Gerente e Orçamentista. A Recepção também cuida de clientes e oportunidades.

## Sumário

- [Como encontrar um orçamento](#como-encontrar-um-orçamento)
- [Como fazer um orçamento](#como-fazer-um-orçamento)
- [Como entender e ajustar o preço](#como-entender-e-ajustar-o-preço)
- [Como enviar o orçamento e liberar margem baixa](#como-enviar-o-orçamento-e-liberar-margem-baixa)
- [Como registrar a resposta do cliente e gerar a OS](#como-registrar-a-resposta-do-cliente-e-gerar-a-os)
- [O que o cliente vê no link do orçamento](#o-que-o-cliente-vê-no-link-do-orçamento)
- [Como acompanhar oportunidades](#como-acompanhar-oportunidades)
- [Como marcar e concluir atividades](#como-marcar-e-concluir-atividades)
- [Como encontrar um cliente](#como-encontrar-um-cliente)
- [Como cadastrar um cliente](#como-cadastrar-um-cliente)

## Como encontrar um orçamento

**Para que serve**

Ver o que está esperando o cliente e o que está com margem baixa.

**Passo a passo**

1. No menu, toque em **Orçamentos**.
2. Digite em **Buscar por número, peça ou cliente**.
3. Filtre pela situação: rascunho, enviado, em negociação, aprovado, recusado, expirado ou convertido. Para ver tudo, toque em **Todos**.
4. Toque no orçamento para abrir.

![Lista de orçamentos](img/orcamentos.png)

**Se algo der errado**

- "Nenhum orçamento ainda": crie o primeiro pelo botão **Novo orçamento**.

## Como fazer um orçamento

**Para que serve**

Montar o preço de uma peça ou serviço com base no que ele realmente custa. O ProMEC usa a Tabela de Custos vigente, que é a tabela com o custo-hora cheio das máquinas em uso hoje. Custo-hora cheio é o custo de uma hora já com a parte das despesas fixas da empresa.

**Passo a passo**

1. Em **Orçamentos**, toque em **Novo orçamento**.
2. Escolha o **Cliente**.
3. Preencha **Peça ou serviço**, por exemplo "Bucha de latão H7".
4. Em **Quantas peças?**, digite ou use **-** e **+**.
5. Escolha **Válido até** e o **Segmento**: **Oficina**, **Usinagem** ou **Caldeiraria**.
6. Em **Material**, toque em **Material** para lançar uma peça ou insumo. Você pode escolher um **Item do estoque**, que traz o custo médio, ou deixar **Sem vínculo com o estoque (preço à mão)**. Preencha **Descrição**, **Conta** (por peça ou por lote), **Quantidade** e **Custo unitário**.
7. Para barra ou perfil, toque em **Material por corte** e preencha **Comprimento**, **Sobra de corte**, **Peso por metro** e **Preço do kg**.
8. Se precisar de ferramenta só para este serviço, em **Ferramental específico** toque em **Adicionar**.
9. Em **Operações na máquina**, toque em **Adicionar operação**. Escolha a **Máquina**, o **Ciclo por peça** e o **Setup por lote**, em horas. Setup é o preparo da máquina: conta uma vez por lote, não por peça.
10. Se houver trabalho manual, em **Mão de obra avulsa** toque em **Adicionar** e preencha **Centro**, **Conta**, **Tempo padrão** e **Dificuldade**.
11. Em **Terceiros e frete**, toque em **Terceiro** ou **Frete**. No frete, informe o **Valor fechado** ou a distância em km e o **R$ por km**.
12. Toque em **Salvar rascunho**.

![Montagem de um orçamento](img/orcamento-editor.png)

Para apagar uma linha, use a lixeira. No teclado, **Alt** com a seta para baixo cria outra linha.

**Se algo der errado**

- "Para quem é o orçamento? Escolha o cliente.": falta o cliente.
- "Dê um nome à peça ou ao serviço, como “Bucha de latão H7”.": preencha o nome.
- "Diga quantas peças são: o lote precisa de pelo menos 1.": corrija a quantidade.
- "Ainda não há Tabela de Custos vigente": peça a quem cuida dos custos para publicar uma. Veja [Custos](05-custos.md).
- Aviso de cliente bloqueado: fale com o financeiro.
- "Saiu uma Tabela de Custos mais nova": toque em **Recalcular com a vigente**.
- "O custo de algum material mudou": o custo mudou mais de 5%. Confira os materiais.
- "alterações não salvas": salve antes de sair.

## Como entender e ajustar o preço

**Para que serve**

Saber de onde veio o preço e quanto sobra para a empresa. A margem mínima é o menor ganho aceito. Abaixo dela, alguém precisa autorizar.

**Passo a passo**

1. Em **Formação do preço**, confira **Impostos**, **Comissão**, **Margem alvo** (o ganho que você quer) e **Margem mínima**.
2. Em **Método**, escolha **Divisor** (o preço é o custo dividido pelo que sobra depois de impostos, comissão e margem) ou **Markup sobre o custo** (um percentual somado ao custo).
3. Preencha **Condição de pagamento**, como "28 dias", "30/60/90" ou "entrada + 30". Vazio usa a do cliente. Preencha **Vendedor** e **Observações**.
4. Em **Prazo**, veja **Dá para entregar em** e **Ocupação no período**. Toque em **Usar esta data** ou preencha **Prazo prometido ao cliente**. Esse bloco depende da permissão de ver o planejamento.
5. No quadro **Como chegamos nesse preço**, veja a barra com as partes do preço, o **Preço do lote**, o preço por peça e a **Margem que sobra**.
6. Arraste o **Desconto** (de 0 a 30%) para testar.
7. Veja em **Mais peças, menos por peça: o setup se dilui** como o preço cai com mais peças.
8. Toque em **Ver a conta completa** para o detalhe.

**Se algo der errado**

- "Dá para enviar, mas a margem ficou abaixo do alvo": diminua o desconto, se quiser ganhar mais.
- Margem abaixo do mínimo: veja a próxima tarefa.
- Aviso de ocupação acima de 90%: o prazo está apertado. Confira o planejamento.

## Como enviar o orçamento e liberar margem baixa

**Para que serve**

Marcar o orçamento como enviado ao cliente.

**Passo a passo**

1. Abra o orçamento em rascunho ou em negociação.
2. Toque em **Enviar para** seguido do nome do cliente. O ProMEC salva e marca como enviado.
3. Para mandar o link, com o orçamento enviado ou em negociação, toque em **Enviar link ao cliente**.
4. Na janela, toque em **Copiar link**, **Enviar no WhatsApp** ou **Abrir no e-mail**. Você também pode usar **Copiar texto**.
5. Toque em **Fechar**.

Se a margem estiver abaixo do mínimo:

1. Salve o orçamento.
2. Quem pode liberar margem (permissão "Liberar orçamento com margem abaixo do mínimo") toca em **Liberar margem**.
3. Preencha **Justificativa**, com pelo menos 5 letras.
4. Toque em **Liberar**.

**Se algo der errado**

- "Peça um ok ao gestor antes de enviar.": o seu perfil não libera margem. Chame o gestor.
- **Liberar margem** apagado: salve antes.
- "Não deu para copiar. Selecione o texto e copie à mão.": faça a cópia manualmente.
- O link antigo parou: cada link novo cancela o anterior. Mande o mais recente.

## Como registrar a resposta do cliente e gerar a OS

**Para que serve**

Guardar o que o cliente decidiu e abrir a ordem de serviço (OS), que é o pedido em produção.

**Passo a passo**

1. Abra o orçamento enviado ou em negociação.
2. Se o cliente aprovou, toque em **Cliente aprovou** (ou **Aprovar**, na negociação).
3. Se ele pediu mudança, toque em **Negociar e ajustar**, altere e use **Salvar nova versão**.
4. Se recusou, toque em **Recusar**. Em **Por que não fechou?**, escolha **Preço**, **Prazo**, **Fechou com outro**, **Desistiu** ou **Outro**. No motivo preço, informe **Quanto o cliente aceitaria pagar?**. Se souber, preencha **Concorrente (se souber)** e **Observação**. Toque em **Registrar perda**.
5. Com o orçamento aprovado, toque em **Converter em OS**.

**Se algo der errado**

- "Com motivo preço, diga o valor que fecharia": preencha o valor.
- Não consegue editar: só rascunho e em negociação podem ser alterados.
- Orçamento convertido: acompanhe pela OS, no manual de [Operação](03-operacao.md).

## O que o cliente vê no link do orçamento

**Para que serve**

O cliente lê e aprova o orçamento no celular, sem senha. Ele não vê o seu custo nem a sua margem.

**Passo a passo do cliente**

1. Abre o link e vê o número, a peça, o **Valor total**, o desconto, **O que está incluído**, a entrega, o pagamento e a validade.
2. Para aprovar, toca em **Aprovar orçamento**.
3. Preenche **Seu nome completo**, marca **Li as condições e aprovo este orçamento** e confirma. O sistema guarda nome, data, hora e o endereço de internet de quem aprovou.
4. A OS é aberta, e o cliente pode tocar em **Acompanhar a produção**.
5. Para pedir mudança, toca em **Pedir ajuste**, preenche **Seu nome** e **Mensagem** e envia.

![Orçamento visto pelo cliente](img/portal-orcamento.png)

**Se algo der errado (mensagens para o cliente)**

- "Escreva seu nome completo para registrar o aceite." e "Marque a caixa confirmando que leu as condições.": falta preencher.
- "Este link não vale mais": envie um link novo.
- "A validade deste orçamento terminou": faça uma nova proposta.
- "Muitos acessos em pouco tempo. Espere um minuto": aguarde.
- "Não conseguimos conectar": o cliente precisa conferir a internet.

## Como acompanhar oportunidades

**Para que serve**

Acompanhar cada possível venda, do primeiro contato até ganhar ou perder. Os orçamentos enviados entram aqui sozinhos.

**Passo a passo**

1. No menu, toque em **Oportunidades**.
2. Escolha a aba **Funil**, **Tabela**, **Minha agenda** ou **Indicadores**.
3. Para criar, toque em **Nova oportunidade**.
4. Preencha **Título**, **Cliente** (ou **Ainda sem cadastro** e o **Contato**), **Origem**, **Etapa**, **Valor estimado**, **Responsável** e **Observação**.
5. Toque em **Salvar**.
6. Para mudar de etapa, arraste o cartão ou escolha a etapa nele: Lead, Contato, Orçamento enviado, Negociação, Ganho ou Perdido.
7. Se perdeu, use **Perder** ou leve para Perdido e informe o motivo.
8. Na aba **Indicadores**, escolha 3, 6 ou 12 meses para ver o ciclo médio, o preço aceito sobre o ofertado, o NPS (nota de satisfação do cliente), a conversão por vendedor e por segmento e os motivos de perda.

![Funil de oportunidades](img/crm.png)

**Se algo der errado**

- "Dê um nome que você reconheça no funil.": preencha o título.
- "Escolha um cliente ou anote o contato.": informe um dos dois.

## Como marcar e concluir atividades

**Para que serve**

Não esquecer ligações, visitas e retornos.

**Passo a passo**

1. Dentro da oportunidade, ou em **Minha agenda** com **Nova atividade**, escolha o **Tipo** (Ligação, Visita, Mensagem, E-mail ou Tarefa), **Quando** e o **Assunto**.
2. Toque em **Agendar**.
3. Em **Minha agenda**, veja **Atrasadas**, **Hoje** e **Próximos dias**.
4. Toque em **Concluir** e responda **Como foi?**.
5. Se quiser, ligue **Marcar o próximo passo** e preencha os dados.
6. Toque em **Concluir**.

**Se algo der errado**

- Atividade em **Atrasadas**: conclua ou combine uma nova data.

## Como encontrar um cliente

**Para que serve**

Achar um cliente e ver a situação dele.

**Passo a passo**

1. No menu, toque em **Clientes**.
2. Busque por nome, fantasia, CNPJ ou cidade.
3. Filtre por **Todos**, **Ativos**, **Bloqueados** ou **Inativos**.
4. Toque no cliente para abrir o cadastro.

![Lista de clientes](img/clientes.png)

**Se algo der errado**

- Não achou: tire o filtro e tente pelo CNPJ.

## Como cadastrar um cliente

**Para que serve**

Ter os dados de quem compra de você, com condição de pagamento e limite de crédito.

**Passo a passo**

1. No menu, toque em **Clientes**. [Procure antes](#como-encontrar-um-cliente), para não repetir.
2. Toque em **Novo cliente**.
3. Em **Quem é**, escolha **Empresa (CNPJ)** ou **Pessoa física (CPF)** e preencha o documento, o nome e o **Nome fantasia**.
4. Em **Contato**, preencha **E-mail**, **Telefone**, **Cidade** e **UF**.
5. Em **Pagamento**, preencha **Condição de pagamento** e **Limite de crédito**.
6. Em **Situação**, escolha **Ativo**, **Bloqueado** ou **Inativo**.
7. Toque em **Salvar**.
8. No cliente já salvo, você pode tocar em **Novo orçamento para este cliente** e ver a **Ficha 360°**, com as abas **Comercial**, **Produção**, **Financeiro** e **Relacionamento**.
9. Para tirar de uso, toque em **Inativar** e confirme.

![Cadastro de um cliente](img/cliente-form.png)

**Se algo der errado**

- "Esse CNPJ/CPF não fecha nos dígitos verificadores": confira o número.
- "Informe o CNPJ com 14 dígitos.": número incompleto.
- "Informe a razão social" ou "Esse e-mail parece incompleto": corrija o campo.
- Documento repetido: o cliente já existe. Procure na lista.
- "Bloqueado por inadimplência": o cliente tem conta vencida. Quem gerencia o financeiro pode tocar em **Liberar por 7 dias**. Veja os valores em **Ver os títulos**.
