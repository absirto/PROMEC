# Financeiro

Para quem cobra, paga e acompanha o dinheiro.

Ver esta área depende da permissão de ver o financeiro. Lançar e dar baixa exige gerenciar o financeiro (nos perfis padrão, Administrador, Gerente e Financeiro). Estornar tem permissão própria.

## Sumário

- [Como cadastrar contas do banco e do caixa](#como-cadastrar-contas-do-banco-e-do-caixa)
- [Como cadastrar centros de custo](#como-cadastrar-centros-de-custo)
- [Como receber de um cliente](#como-receber-de-um-cliente)
- [Como pagar uma conta](#como-pagar-uma-conta)
- [Como fazer um lançamento avulso](#como-fazer-um-lançamento-avulso)
- [Como renegociar, cancelar ou estornar](#como-renegociar-cancelar-ou-estornar)
- [Como cadastrar contas que se repetem](#como-cadastrar-contas-que-se-repetem)
- [Como ler o fluxo de caixa](#como-ler-o-fluxo-de-caixa)
- [Como ler a DRE gerencial](#como-ler-a-dre-gerencial)
- [Como fechar as comissões](#como-fechar-as-comissões)

## Como cadastrar contas do banco e do caixa

**Para que serve**

Saber onde o dinheiro está. Faça isso antes de dar a primeira baixa.

**Passo a passo**

1. No menu, abra **Financeiro** e toque em **Contas e centros de custo**, aba **Contas bancárias**.
2. Toque em **Nova conta**.
3. Preencha **Nome** e **Tipo** (**Conta bancária** ou **Caixa físico**). No banco, informe **Banco**, **Agência** e **Número da conta**.
4. Preencha **Saldo inicial** e **Data do saldo**.
5. Toque em **Cadastrar**.
6. Para mover dinheiro, toque em **Transferir**, escolha **Sai de** e **Vai para**, o **Valor** e a **Data**, e confirme em **Transferir**.

![Contas e centros de custo](img/contas.png)

**Se algo der errado**

- "Como a equipe chama essa conta?" ou "Em que dia o saldo era esse?": preencha o campo.
- "Origem e destino precisam ser contas diferentes.": troque uma delas.
- Aviso de conta negativa: confira o valor.
- **Transferir** apagado: é preciso ter duas contas ativas.

## Como cadastrar centros de custo

**Para que serve**

Centro de custo diz o que cada gasto representa. É diferente do centro de trabalho (a máquina).

**Passo a passo**

1. Na aba **Centros de custo**, toque em **Novo centro de custo**.
2. Preencha **Nome** e **Tipo** (**Fixo** ou **Variável**).
3. Ligue **Compõe o custo fixo** se o gasto é despesa fixa e escolha a **Categoria do custo fixo**.
4. Ligue **Custo direto de um centro de trabalho** se o gasto é de uma máquina. Escolha o **Centro de trabalho** e o **Componente** (Manutenção, Insumos, Energia ou Outros).
5. Toque em **Cadastrar**.

**Se algo der errado**

- "Em qual linha do custo fixo esse gasto entra?" ou "De qual máquina é esse gasto?": escolha a opção.
- Centro marcado **do sistema**: é usado pelo próprio ProMEC e não pode ser editado.

## Como receber de um cliente

**Para que serve**

Dar baixa, isto é, marcar que o dinheiro entrou. Os valores a receber nascem na entrega da OS. Cada um é chamado de título.

**Passo a passo**

1. No menu, toque em **Contas a receber**.
2. Busque por número, cliente, OS ou nota. Filtre por **Em aberto**, **Vencidos**, **Recebidos**, **Renegociados**, **Cancelados** ou **Todos**, por datas, centro de custo ou mês.
3. Toque no título e em **Receber**.
4. Informe **Data do recebimento** e **Conta de entrada**.
5. Confira **Valor recebido**, **Desconto**, **Multa** e **Juros**. O sistema calcula os encargos do atraso.
6. Toque em **Confirmar** seguido do valor. Se receber só parte, o resto continua em aberto.
7. Para vários de uma vez, marque os títulos, toque em **Receber em lote**, escolha data e conta e toque em **Baixar**.

![Contas a receber](img/receber.png)

**Se algo der errado**

- "Passa do devido": diminua o valor e lance a diferença à parte.
- Botão de confirmar apagado: escolha a conta.
- Cliente bloqueado: o atraso antigo bloqueia o cliente. Receber ou renegociar resolve a origem do problema.

## Como pagar uma conta

**Para que serve**

Registrar o que saiu. As contas a pagar nascem das compras recebidas, das contas que se repetem, das comissões e de lançamentos avulsos.

**Passo a passo**

1. No menu, toque em **Contas a pagar**.
2. Busque por número, fornecedor, pedido ou nota e use os mesmos filtros (aqui o filtro se chama **Pagos**).
3. Toque no título e em **Pagar**.
4. Informe data e conta, confira os valores e toque em **Confirmar**.
5. Para vários, use **Pagar em lote**.

![Contas a pagar](img/pagar.png)

**Se algo der errado**

- "Passa do devido": ajuste o valor.

## Como fazer um lançamento avulso

**Para que serve**

Registrar o que não vem de OS, compra ou recorrência.

**Passo a passo**

1. Em **Contas a receber** ou **Contas a pagar**, toque em **Novo lançamento**.
2. Escolha **Cadastrado** ou **Avulso** e informe quem é.
3. Preencha **Descrição**, **Centro de custo**, **Competência** (o mês a que o valor pertence) e **Valor total**.
4. Para parcelar, preencha **Condição (opcional)**, como "30/60/90", e a **Data base**. Sem parcelas, preencha **Vencimento**.
5. Se quiser, informe **Documento fiscal** e **Observação**.
6. Confira as parcelas e toque em **Lançar**.

**Se algo der errado**

- "De quem é?", "Descreva o lançamento." ou "Informe o valor.": complete.
- "Sem centro de custo a DRE não fecha.": escolha o centro de custo.

## Como renegociar, cancelar ou estornar

**Para que serve**

Corrigir um título sem apagar o histórico.

**Passo a passo**

1. Abra o título.
2. **Renegociar:** informe **Nova condição**, **Data base** e **Valor renegociado**, e toque em **Renegociar**. O antigo fica como renegociado.
3. **Cancelar:** só aparece se não houve baixa. Escreva o **Motivo** (pelo menos 5 letras) e toque em **Cancelar título**.
4. **Estornar** (desfazer uma baixa): na lista de baixas, toque em **Estornar**, escreva o **Motivo** e confirme. A comissão gerada também é desfeita.

**Se algo der errado**

- Não há **Estornar**: o seu perfil não tem essa permissão.

## Como cadastrar contas que se repetem

**Para que serve**

A recorrência cria sozinha, todo mês, a conta a pagar de aluguel, seguro, sistema e outros.

**Passo a passo**

1. No menu, toque em **Recorrências** e em **Nova recorrência**.
2. Preencha **Descrição**, **Fornecedor**, **Centro de custo**, **Valor mensal**, **Dia do vencimento**, **Início** e **Fim** (vazio se não tem fim).
3. Deixe **Ativa** ligada e toque em **Cadastrar**.
4. Para adiantar um mês, escolha o mês e toque em **Gerar** seguido do nome do mês. Nada é duplicado.

![Recorrências](img/recorrencias.png)

**Se algo der errado**

- "Escolha o centro de custo" ou "Informe o valor mensal.": complete.
- "Um dia entre 1 e 31.": em meses curtos, vence no último dia.
- "O fim precisa vir depois do início.": corrija as datas.

## Como ler o fluxo de caixa

**Para que serve**

Ver quanto há hoje e como o saldo deve ficar.

**Passo a passo**

1. No menu, toque em **Fluxo de caixa**.
2. Veja **Saldo nas contas hoje** e **Menor saldo previsto**.
3. Escolha **Agrupar por** (**Dia**, **Semana** ou **Mês**) e o **Horizonte** (30, 60, 90 ou 180 dias).
4. Confira o gráfico, a tabela e **Realizado e previsto**.

![Fluxo de caixa](img/fluxo.png)

**Se algo der errado**

- "Nada previsto nesse período": aumente o horizonte ou lance as contas.
- Caixa negativo: cobre os vencidos, negocie pagamentos ou adie compras.

## Como ler a DRE gerencial

**Para que serve**

A DRE mostra o resultado do mês: o que entrou pelos serviços, menos os custos deles, menos as despesas fixas. Não serve para imposto.

**Passo a passo**

1. No menu, toque em **DRE gerencial**.
2. Escolha o mês e, se quiser, o segmento.
3. Veja **Receita bruta**, **Margem de contribuição** (o que sobra depois dos custos de cada serviço) e o resultado.
4. Em **Ponto de equilíbrio**, veja quanto falta faturar para pagar as despesas fixas.

![DRE gerencial](img/dre.png)

**Se algo der errado**

- "Nada apurado em" um mês: confira a competência ou volte um mês.
- "Ainda sem receita": nenhuma OS foi faturada naquele mês.

## Como fechar as comissões

**Para que serve**

A comissão é calculada quando o recebimento de uma OS é baixado. Fechar o mês cria a conta a pagar de cada vendedor.

**Passo a passo**

1. No menu, toque em **Comissões** e escolha o mês.
2. Confira os recebimentos de cada vendedor.
3. Toque em **Fechar a competência** e em **Fechar e gerar títulos**.

Depois de fechado, o mês fica travado.

![Comissões](img/comissoes.png)

**Se algo der errado**

- "Nenhuma comissão em" um mês: ainda não houve recebimento de OS.
- Sem o botão de fechar: o fechamento é feito por quem gerencia o financeiro.
