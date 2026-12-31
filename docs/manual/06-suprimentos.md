# Suprimentos

Para quem compra, recebe material e cuida do estoque.

Gerenciar estoque e compras é para quem tem essa permissão (nos perfis padrão, Administrador, Gerente e Compras).

## Sumário

- [Como consultar os itens](#como-consultar-os-itens)
- [Como cadastrar um item](#como-cadastrar-um-item)
- [Como consultar os fornecedores](#como-consultar-os-fornecedores)
- [Como cadastrar um fornecedor](#como-cadastrar-um-fornecedor)
- [Como consultar o estoque](#como-consultar-o-estoque)
- [Como registrar um movimento de estoque](#como-registrar-um-movimento-de-estoque)
- [Como fazer o inventário](#como-fazer-o-inventário)
- [Como pedir material e abrir uma cotação](#como-pedir-material-e-abrir-uma-cotação)
- [Como comparar preços e escolher o fornecedor](#como-comparar-preços-e-escolher-o-fornecedor)
- [Como aprovar e receber um pedido](#como-aprovar-e-receber-um-pedido)

## Como consultar os itens

**Para que serve**

Ver os materiais, insumos, peças e ferramentas já cadastrados.

**Passo a passo**

1. No menu, abra **Cadastros** e toque em **Itens**.
2. Procure o item na lista.
3. Toque nele para abrir o cadastro e ver o saldo.

![Lista de itens](img/itens.png)

**Se algo der errado**

- "Nenhum item cadastrado": comece pelo botão **Novo item**.

## Como cadastrar um item

**Para que serve**

Ter cada material, insumo ou peça com unidade, custo e limites de estoque.

**Passo a passo**

1. No menu, abra **Cadastros**, toque em **Itens** e em **Novo item**.
2. Em **O que é**, preencha **Código**, **Descrição**, **Tipo** e **Categoria de despesa**. Ligue **Rastreável por lote** se o material exige lote e certificado.
3. Em **Unidades**, preencha **Unidade de compra**, **Unidade de consumo** e **Fator de conversão** (quanto vem em cada unidade de compra). Para barra e perfil, preencha **Peso por metro**.
4. Em **Custo e preço**, preencha **Custo médio** (só no item novo; depois o recebimento atualiza) e **Fornecedor preferido**. Para peça de venda, há **Preço de venda** e **Margem da peça**.
5. Em **Estoque**, preencha **Estoque mínimo** e **Estoque máximo**.
6. Toque em **Salvar**.
7. Para tirar de uso, toque em **Inativar**. O histórico fica guardado.

![Cadastro de um item](img/item-form.png)

**Se algo der errado**

- "Dê um código curto" ou "Descreva o item como o comprador procura": preencha o campo.
- "Quantos ... vêm em 1 ...? Sem isso o estoque não fecha.": informe o fator de conversão.
- "O máximo precisa ser maior que o mínimo.": corrija os limites.
- Código repetido: use outro código.

## Como consultar os fornecedores

**Para que serve**

Comparar prazo e avaliação de quem vende para você.

**Passo a passo**

1. No menu, abra **Cadastros** e toque em **Fornecedores**.
2. Busque por nome, CNPJ ou cidade.
3. Filtre por **Todos**, **Ativos**, **Bloqueados** ou **Inativos**.
4. Veja **Prazo médio** e **Avaliação** e toque no fornecedor para abrir.

![Lista de fornecedores](img/fornecedores.png)

**Se algo der errado**

- Não achou: tire o filtro.

## Como cadastrar um fornecedor

**Para que serve**

Ter quem vende para você, com prazo, condição de pagamento e nota de desempenho.

**Passo a passo**

1. No menu, abra **Cadastros**, toque em **Fornecedores** e em **Novo fornecedor**.
2. Em **Quem é**, escolha **Empresa (CNPJ)** ou **Pessoa física (CPF)** e preencha documento, nome, **Nome fantasia** e **Situação**.
3. Em **O que fornece e como**, marque as **Categorias** e preencha **Prazo médio de entrega** e **Condição de pagamento** (ela define o vencimento da conta a pagar).
4. Em **Contato**, preencha **E-mail**, **Telefone**, **Cidade** e **UF**.
5. Toque em **Salvar**.
6. Depois dos recebimentos, veja no quadro **Como ele entrega** a nota e os últimos preços.

![Cadastro de fornecedor](img/fornecedor-form.png)

**Se algo der errado**

- "Esse número não fecha nos dígitos verificadores": confira na nota fiscal.
- "Informe o CNPJ completo." ou "Informe o nome como está na nota.": complete o campo.
- Documento repetido: o fornecedor já existe.

## Como consultar o estoque

**Para que serve**

Saber o que tem, onde está e quanto vale.

**Passo a passo**

1. No menu, abra **Suprimentos** e toque em **Estoque**.
2. No alto, veja o valor em estoque e os itens abaixo do mínimo.
3. Na aba **Saldos**, busque por código ou descrição e filtre por local ou **Abaixo do mínimo**. **Físico** é o que existe, **Reservado** já tem dono e **Disponível** é o que sobra.
4. Em **Movimentos**, veja entradas e saídas, de onde vieram e quem fez.
5. Em **Lotes**, veja saldo e certificado de cada lote. Toque para rastrear.
6. Em **Curva ABC**, veja o que mais pesa no consumo (classe A). Escolha 3, 6 ou 12 meses.
7. Em **Consumo por centro**, compare o que saiu para cada máquina com o que está no cadastro dela.

![Tela de estoque](img/estoque.png)

**Se algo der errado**

- "Nada com esse filtro": troque o local ou limpe a busca. Item sem movimento não tem saldo.

## Como registrar um movimento de estoque

**Para que serve**

Anotar saídas, ajustes e devoluções que não vêm de um pedido ou de uma OS.

**Passo a passo**

1. Em **Estoque**, toque em **Novo movimento**.
2. Em **O que aconteceu**, escolha **Saída para centro** (insumo para uma máquina), **Ajuste**, **Transferência**, **Perda**, **Devolução de OS** ou **Entrada avulsa**.
3. Escolha o **Item**, o **Local** (ou **Sai de**) e a **Quantidade**. No ajuste, número positivo soma e negativo tira.
4. Preencha o que a tela pedir: **Lote**, **Centro de trabalho**, **Vai para**, **OS de origem** ou **Motivo**.
5. No ajuste e na entrada avulsa, preencha **Justificativa (obrigatória)**.
6. Toque em **Registrar**.

**Se algo der errado**

- "Não tem tudo isso disponível": confira o local ou se há reserva para uma OS.
- "Esse item é rastreável: escolha de qual lote está saindo.": escolha o lote.
- "Só insumo e ferramenta geral vão para centro.": matéria-prima e peça saem pela OS.

## Como fazer o inventário

**Para que serve**

Conferir a prateleira e acertar o sistema.

**Passo a passo**

1. Em **Estoque**, abra **Inventário** e escolha o **Local**.
2. Digite a quantidade contada de cada item.
3. Toque em **Revisar e fechar**.
4. Confira as diferenças e toque em **Gerar os ajustes**. Para voltar, toque em **Voltar a contar**.

**Se algo der errado**

- "Nenhum item com saldo nesse local.": escolha outro local.

## Como pedir material e abrir uma cotação

**Para que serve**

A requisição diz o que falta. A cotação pede preço aos fornecedores.

**Passo a passo**

1. No menu, abra **Suprimentos** e toque em **Compras**, aba **Requisições**.
2. Para pedir à mão, toque em **Nova requisição**, escolha o item e a quantidade, use **Mais um item** se precisar e toque em **Registrar requisição**.
3. Para o sistema pedir o que está abaixo do mínimo, toque em **Gerar pelo ponto de pedido**.
4. Marque as requisições abertas.
5. Em **Montar cotação**, toque nos fornecedores.
6. Toque em **Cotar com** e a quantidade de fornecedores.

![Tela de compras](img/compras.png)

**Se algo der errado**

- "Escolha pelo menos um item e a quantidade que falta.": complete a requisição.
- "Nada novo abaixo do mínimo": já há requisição para esses itens.
- "Ainda não há fornecedores cadastrados.": cadastre um antes.

## Como comparar preços e escolher o fornecedor

**Para que serve**

Escolher com justiça. A nota do comparativo pesa 60% no preço com frete, 25% no prazo e 15% na avaliação.

**Passo a passo**

1. Em **Compras**, aba **Cotações**, abra a cotação.
2. Em cada fornecedor, preencha o preço de cada item, o **Frete** e o **Prazo**.
3. Toque em **Salvar resposta**.
4. Veja o **Comparativo**.
5. Toque em **Escolher** no fornecedor. Se não for o primeiro colocado, escreva a **Justificativa** (pelo menos 5 letras).
6. O pedido de compra é gerado.

![Comparativo de cotação](img/cotacao-detalhe.png)

**Se algo der errado**

- "sem resposta completa": preencha todos os preços e o prazo.
- **Escolher** apagado: salve a resposta antes.

## Como aprovar e receber um pedido

**Para que serve**

Autorizar compras grandes e dar entrada no material. O recebimento lança o estoque e a conta a pagar.

**Passo a passo**

1. Em **Compras**, aba **Pedidos**, abra o pedido.
2. Se estiver **Aguardando aprovação**, quem tem permissão de aprovar pedido toca em **Aprovar pedido**.
3. Quando o material chegar, toque em **Registrar recebimento**.
4. Em **Guardar em**, escolha o local e informe a **Nota fiscal**.
5. Confira cada **Quantidade recebida** e **Preço unitário na nota**. Use zero no que não veio.
6. Em material rastreável, preencha **Lote**, **Certificado nº**, **Corrida** (o número da fornada do aço) e **Norma**.
7. Confira **Conta a pagar deste recebimento** e toque em **Dar entrada no estoque**.

![Pedido de compra](img/pedido-detalhe.png)

Para desistir, toque em **Cancelar pedido** e avise o fornecedor. Isso vale para pedido aguardando aprovação ou aprovado.

**Se algo der errado**

- "Este pedido ainda não foi aprovado": peça a aprovação.
- "Esse material é rastreável: sem o certificado": preencha os quatro dados.
- "Escolha o local" ou "Informe a quantidade de pelo menos um item.": complete.
- Aviso de preço ou quantidade diferente: a diferença fica registrada. Preço mais de 2% fora pesa na nota do fornecedor.
