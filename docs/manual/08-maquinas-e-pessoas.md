# Máquinas e pessoas

Para quem cuida das máquinas e da equipe.

Gerenciar manutenção é para quem tem essa permissão (nos perfis padrão, Administrador, Gerente e Produção). Gerenciar o RH é para Administrador e Gerente. Salários só aparecem para quem tem permissão de ver salários.

## Sumário

- [Como registrar uma quebra](#como-registrar-uma-quebra)
- [Como criar um plano preventivo](#como-criar-um-plano-preventivo)
- [Como tocar uma ordem de manutenção](#como-tocar-uma-ordem-de-manutenção)
- [Como levar os números da manutenção para os custos](#como-levar-os-números-da-manutenção-para-os-custos)
- [Como consultar os funcionários](#como-consultar-os-funcionários)
- [Como cadastrar um funcionário](#como-cadastrar-um-funcionário)
- [Como registrar férias, faltas e outras ausências](#como-registrar-férias-faltas-e-outras-ausências)
- [Como controlar as habilitações](#como-controlar-as-habilitações)
- [Como ver disponibilidade e produtividade](#como-ver-disponibilidade-e-produtividade)

## Como registrar uma quebra

**Para que serve**

Avisar que a máquina parou. O planejamento deixa de contar com ela e os serviços que estavam nela são pausados.

**Passo a passo**

1. No menu, abra **Máquinas e pessoas** e toque em **Manutenção**.
2. Toque em **Registrar quebra**.
3. Escolha o **Centro**, escreva **O que aconteceu** e **Desde quando**.
4. Toque em **Continuar**, confira os serviços que vão parar e toque em **Registrar quebra**.
5. Toque em **Abrir** seguido do número da ordem, ou em **Fechar**.

![Tela de manutenção](img/manutencao.png)

**Se algo der errado**

- "Escolha o centro que quebrou." ou "Conte o que aconteceu": complete.
- "Não deu para conferir as OS em andamento agora.": os serviços na máquina serão pausados mesmo assim.

## Como criar um plano preventivo

**Para que serve**

Fazer a revisão antes de quebrar. A ordem abre sozinha quando a data ou as horas se aproximam.

**Passo a passo**

1. Em **Manutenção**, aba **Planos**, toque em **Novo plano**.
2. Escolha o **Centro** e preencha **Nome do plano**.
3. Em **Quando vence**, escolha **Por horas de uso** ou **Por calendário** e preencha **A cada**.
4. Preencha **Duração da parada** e **Última execução**.
5. Monte o **Checklist** com **Incluir item**.
6. Deixe **Plano ativo** ligado e toque em **Criar plano**.

Na lista, cada plano aparece como Em dia, Próxima ou Vencida.

**Se algo der errado**

- "Informe de quantas em quantas horas de uso." ou "Informe de quantos em quantos dias.": preencha o intervalo.

## Como tocar uma ordem de manutenção

**Para que serve**

Registrar o serviço feito na máquina e quanto custou.

**Passo a passo**

1. Na aba **Ordens**, abra uma ordem. Para criar à mão, toque em **Nova ordem**, preencha **Centro**, **Tipo** (**Preventiva** ou **Corretiva**), **Serviço**, **Dia previsto** e **Execução** (**Interna** ou **Externa**, com **Fornecedor**), ligue se quiser **Bloquear a agenda no dia** e toque em **Abrir ordem**.
2. Toque em **Iniciar**.
3. Toque em **Lançar custo** e escolha **Peça do estoque**, **Mão de obra** ou **Serviço de terceiro**. Preencha e toque em **Lançar**.
4. Toque em **Concluir**, marque o checklist, escreva a **Observação**, confira **Horas parado** e toque em **Concluir ordem**.
5. Para desistir, toque em **Cancelar ordem** e escreva o **Motivo**.

Depois de concluir, retome cada OS pausada na tela dela.

**Se algo der errado**

- "Para bloquear a agenda, informe o dia previsto.": preencha a data.
- "Só há ... disponível": a peça não tem saldo suficiente.
- "Esta ordem já tem peça baixada do estoque ou serviço de terceiro lançado.": remova os custos antes de cancelar.
- "O título desse serviço já foi pago.": estorne a baixa em **Contas a pagar** antes de tirar o custo.

## Como levar os números da manutenção para os custos

**Para que serve**

Comparar o gasto real e as horas reais com o cadastro, e atualizar o que valer a pena.

**Passo a passo**

1. Na aba **Indicadores**, escolha 6 ou 12 meses. **MTBF** é o tempo entre quebras, **MTTR** é o tempo para consertar e **Disponibilidade** é a parte do tempo em que a máquina produziu. Se aparecer **Manter ou substituir?**, compare os valores.
2. Na aba **Proposta ao Motor de Custos**, escolha o mês.
3. Marque **Usar** na manutenção ou nas horas de cada centro.
4. Toque em **Aceitar selecionadas**. Só quem gerencia custos consegue.
5. Toque em **Ir para Tabelas de Custos** e publique um [novo rascunho](05-custos.md#como-criar-e-publicar-a-tabela-de-custos).

**Se algo der errado**

- "Só quem cuida dos custos pode aceitar a proposta.": peça ao gestor.

## Como consultar os funcionários

**Para que serve**

Ver quem está ativo, o custo da equipe e quem está sem centro de trabalho.

**Passo a passo**

1. No menu, abra **Máquinas e pessoas** e toque em **Funcionários**.
2. Busque por nome, função ou vínculo.
3. Filtre por **Ativos**, **Inativos** ou **Todos**.
4. Toque na pessoa para abrir o cadastro.

![Lista de funcionários](img/colaboradores.png)

**Se algo der errado**

- Valor oculto: o seu perfil não pode ver salários.

## Como cadastrar um funcionário

**Para que serve**

O custo de cada pessoa entra no custo-hora das máquinas onde ela trabalha.

**Passo a passo**

1. No menu, abra **Máquinas e pessoas**, toque em **Funcionários** e em **Novo funcionário**.
2. Em **Quem é**, preencha **Nome**, **Função** e **Vínculo** (CLT, PJ, Horista ou Sócio).
3. Em **Escala**, preencha **Jornada no mês**, **Turno** e **Dias de trabalho**.
4. Em **Quanto custa**, preencha **Salário** (ou **Valor mensal**), **Benefícios** e **Encargos**, em **% do salário** ou **Valor em R$**.
5. Confira o quadro **Quanto essa pessoa custa**.
6. Toque em **Salvar**.
7. Para ligar a pessoa a uma máquina, abra o [centro de trabalho](05-custos.md#como-cadastrar-um-centro-de-trabalho).
8. Para tirar de uso, toque em **Inativar**.

![Cadastro de funcionário](img/colaborador-form.png)

**Se algo der errado**

- "Como a equipe chama essa pessoa?", "Informe a jornada do mês" ou "Marque ao menos um dia de trabalho.": complete.
- "Use um percentual entre 0% e 100%.": corrija os encargos.
- Salário oculto: o seu perfil não pode ver. O resto pode ser alterado.

## Como registrar férias, faltas e outras ausências

**Para que serve**

Quando alguém fica fora, a capacidade das máquinas diminui, e a agenda e o apontamento (o registro de trabalho) não aceitam a pessoa.

**Passo a passo**

1. No menu, toque em **RH**, aba **Ausências**, e escolha o mês.
2. Toque em **Nova ausência** ou no dia da pessoa no calendário.
3. Escolha **Quem**, o **Tipo** (Férias, Afastamento, Treinamento, Falta ou Folga), **Início**, **Fim** e **Observação**.
4. Toque em **Registrar**.
5. Para mudar, toque na ausência. Use **Salvar** ou **Remover**.

![Tela de RH](img/rh.png)

**Se algo der errado**

- "O fim precisa ser no mesmo dia ou depois do início.": corrija as datas.
- Ausência sobreposta: a pessoa já tem registro no período.

## Como controlar as habilitações

**Para que serve**

Habilitação é a autorização para a pessoa trabalhar numa máquina. Sem uma válida, o sistema recusa a escala.

**Passo a passo**

1. Em **RH**, abra **Habilitações**.
2. Na tabela **Quem pode trabalhar onde**, toque no cruzamento da pessoa com o centro. As situações são Em dia, Vencendo, Vencida, Sem habilitação e Sem vínculo.
3. Toque em **Adicionar habilitação** ou em **Nova habilitação**.
4. Preencha **Habilitação**, **Emissão**, **Validade** e, se quiser, **Documento**. Toque em **Cadastrar**.
5. Para renovar, toque em **Renovar** (há a lista das que vencem em 30 dias).

**Se algo der errado**

- "A validade precisa ser depois da emissão.": corrija as datas.
- Célula com borda vermelha: alguém está alocado sem habilitação válida.

## Como ver disponibilidade e produtividade

**Para que serve**

Saber quantas horas há de verdade e quanto foi aproveitado.

**Passo a passo**

1. Em **RH**, abra **Disponibilidade** e escolha o mês. Veja **Por pessoa** e **Por centro de trabalho**.
2. Abra **Produtividade** e escolha **Últimos 3 meses** ou **Últimos 6 meses**. Produtividade é a hora apontada dividida pela hora disponível.

**Se algo der errado**

- Aviso **Recalibrar**: a produtividade ficou abaixo da eficiência do cadastro por 2 meses. Revise a eficiência do centro e publique nova tabela.
