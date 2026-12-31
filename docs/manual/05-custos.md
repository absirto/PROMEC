# Custos

Para o dono, o gerente e quem cuida do preço. É daqui que sai o valor de cada hora de trabalho.

Ver custos depende da permissão de ver custos. Alterar depende de gerenciar custos, e publicar a tabela tem permissão própria (nos perfis padrão, Administrador e Gerente). Quem não pode ver o custo-hora enxerga "••••" no lugar do valor.

## Sumário

- [Como o custo-hora é formado](#como-o-custo-hora-é-formado)
- [Como lançar o custo fixo](#como-lançar-o-custo-fixo)
- [Como consultar os centros de trabalho](#como-consultar-os-centros-de-trabalho)
- [Como cadastrar um centro de trabalho](#como-cadastrar-um-centro-de-trabalho)
- [Como criar e publicar a Tabela de Custos](#como-criar-e-publicar-a-tabela-de-custos)
- [Como consultar uma versão da tabela](#como-consultar-uma-versão-da-tabela)

## Como o custo-hora é formado

Centro de trabalho é quem produz horas: máquina, box, bancada, célula de solda ou mão de obra.

1. **Horas reais:** horas de expediente vezes a eficiência. Nenhuma máquina produz 100% do tempo. Exemplo: 220 horas com 75% de eficiência são 165 horas.
2. **Custo específico:** o que o centro gasta por causa dele mesmo, dividido pelas horas reais. Entram a parte do salário e dos encargos de quem opera, benefícios, manutenção, insumos, depreciação (o desgaste do valor da máquina ao longo da vida útil), energia e outros.
3. **Rateio:** a parte das despesas fixas da empresa que cabe a cada hora do centro.
4. **Custo-hora cheio:** custo específico mais rateio. É a base do preço.
5. **Marginal:** o custo específico, sem o rateio. É o piso para preencher hora parada.

Exemplo: R$ 73,33 de custo específico mais R$ 44,44 de rateio dão R$ 117,78 de custo-hora cheio (o sistema calcula com todas as casas antes de arredondar).

O ProMEC não recalcula os orçamentos a cada mudança. Os números novos só valem quando uma nova tabela é publicada.

## Como lançar o custo fixo

**Para que serve**

Informar o que a empresa gasta no mês mesmo sem produzir: aluguel, luz, contabilidade e assim por diante.

**Passo a passo**

1. No menu, abra **Custos** e toque em **Custo fixo**.
2. Escolha o mês.
3. Para aproveitar o mês anterior, toque em **Copiar de** seguido do nome do mês.
4. Em **Novo lançamento**, escolha a **Categoria**, escreva a **Descrição** e o **Valor no mês**.
5. Toque em **Adicionar**.
6. Para corrigir, use o lápis, altere e confirme no ícone de salvar. A lixeira apaga na hora.
7. Se aparecer **Realizado no financeiro**, compare com a tabela. O botão **Importar do financeiro** troca os lançamentos do mês pelo que foi registrado nas contas a pagar. Confirme em **Substituir lançamentos**.

![Lançamentos de custo fixo](img/custo-fixo.png)

**Se algo der errado**

- "Informe quanto custa por mês": o valor precisa ser maior que zero.
- "Esse mês já tem Tabela de Custos vigente": importe num mês sem tabela ou crie um rascunho novo.
- Mudar o custo fixo do mês vigente marca a tabela como desatualizada. Crie um rascunho novo.

## Como consultar os centros de trabalho

**Para que serve**

Ver as máquinas e postos, a situação de cada um e o custo-hora.

**Passo a passo**

1. No menu, abra **Máquinas e pessoas** e toque em **Centros de trabalho**.
2. Busque por nome, código, tipo ou operador.
3. Filtre por **Todos**, **Ativos**, **Em manutenção** ou **Inativos**.
4. Toque num centro para abrir.

![Lista de centros de trabalho](img/centros.png)

**Se algo der errado**

- Não achou: tire o filtro.

## Como cadastrar um centro de trabalho

**Para que serve**

Cada centro tem o seu próprio custo-hora.

**Passo a passo**

1. No menu, abra **Máquinas e pessoas** e toque em **Centros de trabalho**.
2. Toque em **Novo centro de trabalho**.
3. Em **O que é**, preencha **Nome**, **Código**, **Tipo** e **Situação** (**Ativo**, **Em manutenção** ou **Inativo**).
4. Em **Quanto custa por mês**, preencha **Valor de aquisição**, **Vida útil**, **Valor residual** (quanto a máquina ainda valerá no fim), **Manutenção média**, **Insumos e ferramentas gerais**, **Outros**, **Potência do motor**, **Fator de carga** (quanto da potência é usada) e **Tarifa de energia**.
5. Em **Quem opera**, toque em **Alocar pessoa**, escolha a **Pessoa** e o **Tempo aqui**.
6. Em **Capacidade e rateio**, preencha **Horas de expediente**, **Eficiência** e **Dias de trabalho**. Conforme o critério de rateio da empresa, aparece **Peso no rateio** ou **Área ocupada**.
7. Acompanhe o quadro **Custo-hora ao vivo**. Toque em **Como chegamos nesse valor** para ver a conta.
8. Toque em **Salvar**.

![Cadastro de um centro de trabalho](img/centro-form.png)

Num centro já salvo, a tela mostra o que ele gastou de verdade. O botão **Usar a média proposta** copia a média para o cadastro (depois, salve). Para tirar de uso, toque em **Inativar**.

**Se algo der errado**

- "Dê um nome que a equipe reconheça": preencha o nome.
- "Nenhuma máquina roda 100% do tempo": diminua a eficiência.
- "Informe a eficiência": sem ela não há horas reais.
- "Sem a vida útil não dá para calcular a depreciação.": preencha a vida útil.
- "Somando, passa de 100%": a pessoa já está em outros centros. Reduza o **Tempo aqui**.
- "Sem a prévia da tabela agora": o rateio aparece zerado por enquanto.

## Como criar e publicar a Tabela de Custos

**Para que serve**

A Tabela de Custos junta custo fixo, máquinas e pessoas num mês. Cada publicação é uma versão. A tabela vigente é a que os orçamentos novos usam.

**Passo a passo**

1. No menu, abra **Custos** e toque em **Tabela de Custos**.
2. Escolha o mês e toque em **Criar rascunho**. O rascunho ainda não muda nada.
3. Confira o **Custo-hora médio**, o **Custo fixo do mês**, as **Horas reais** e o **Rateio**.
4. Resolva os avisos em "Antes de publicar". Veja também **Vale conferir**.
5. Se mudou algum cadastro, toque em **Recalcular**.
6. Em **O que muda em relação à vigente anterior**, compare máquina por máquina.
7. Toque em **Publicar** e depois em **Publicar agora**. Quem não publica vê "Publicar é com a gestão".

![Versões da Tabela de Custos](img/tabelas-custos.png)

Para jogar um rascunho fora, toque em **Descartar** e em **Descartar rascunho**.

**Se algo der errado**

- "Ainda não dá para publicar": corrija os itens da lista. Os links levam ao cadastro com problema.
- Tabela vigente "desatualizada": algo mudou depois. Toque em **Criar rascunho atualizado**, confira e publique.

## Como consultar uma versão da tabela

**Para que serve**

Entender o custo-hora de cada máquina e o histórico.

**Passo a passo**

1. Abra **Tabela de Custos** e toque na versão.
2. Em cada centro, veja **Custo-hora cheio**, **Específico**, **Rateio** e **Marginal**.
3. Toque em **Como chegamos nesse valor**.
4. Para ver quem mudou o quê, toque em **Histórico de alterações**.

![Detalhe da Tabela de Custos](img/tabela-detalhe.png)

Orçamentos antigos continuam com a versão que usaram. Uma versão encerrada fica só para consulta.

**Se algo der errado**

- "Nenhuma versão por aqui ainda": crie o primeiro rascunho.
