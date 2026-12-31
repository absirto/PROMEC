# Operação

Para quem organiza e acompanha o serviço: dono, gerente, produção e recepção.

A ordem de serviço (OS) é o serviço em andamento. Gerenciar a OS é para quem tem essa permissão (nos perfis padrão, Administrador e Gerente). Quem gerencia o Modo Operador também pode retomar serviços e dar baixa de material.

## Sumário

- [Como encontrar uma OS](#como-encontrar-uma-os)
- [Como abrir um serviço rápido](#como-abrir-um-serviço-rápido)
- [Como acompanhar uma OS](#como-acompanhar-uma-os)
- [Como dar baixa de material e lançar gastos](#como-dar-baixa-de-material-e-lançar-gastos)
- [Como pausar, mudar o prazo ou cancelar](#como-pausar-mudar-o-prazo-ou-cancelar)
- [Como inspecionar, concluir e entregar](#como-inspecionar-concluir-e-entregar)
- [Como ver e imprimir o laudo](#como-ver-e-imprimir-o-laudo)
- [O que o cliente vê no link da OS](#o-que-o-cliente-vê-no-link-da-os)
- [Como organizar o planejamento](#como-organizar-o-planejamento)
- [Como usar a agenda da oficina](#como-usar-a-agenda-da-oficina)
- [Como tratar uma não conformidade](#como-tratar-uma-não-conformidade)
- [Como criar um plano de inspeção](#como-criar-um-plano-de-inspeção)
- [Como rastrear um material](#como-rastrear-um-material)
- [Como registrar uma garantia](#como-registrar-uma-garantia)

## Como encontrar uma OS

**Para que serve**

Ver o andamento de todos os serviços.

**Passo a passo**

1. No menu, toque em **Ordens de Serviço** (no celular, **Ordens**).
2. Digite em **Buscar por número, peça, placa ou cliente**.
3. Filtre por **Todas**, **Atrasadas**, **Aberta**, **Em fila**, **Em execução**, **Pausada**, **Controle de qualidade**, **Concluída**, **Entregue** ou **Cancelada**.
4. Toque no cartão para abrir. Ele mostra o andamento, a máquina, o operador, o prazo e a margem.

![Lista de ordens de serviço](img/ordens.png)

**Se algo der errado**

- Não achou: tire o filtro e busque pelo número ou pela placa.

## Como abrir um serviço rápido

**Para que serve**

Abrir uma OS pequena sem fazer orçamento antes. Vale até o limite definido pela empresa (o padrão é R$ 1.500). Acima disso, faça um [orçamento](02-comercial.md#como-fazer-um-orçamento).

**Passo a passo**

1. Na lista de OS, toque em **Serviço rápido**.
2. Escolha o **Cliente** (só aparecem os ativos).
3. Preencha **Serviço** e **Segmento**.
4. Preencha o que identifica o trabalho. Oficina: **Placa**, **Veículo** e **Km de entrada**. Usinagem: **Desenho**, **Revisão** e **Material**. Caldeiraria: **Projeto**.
5. Preencha **Quantidade**, **Prazo** (vem com dois dias à frente) e **Preço combinado**.
6. Em **Onde e quanto tempo**, toque em **Adicionar operação** e preencha **Operação**, **Centro**, **Setup** (preparo, uma vez) e **Por peça**.
7. Em **Peças e terceiros**, toque em **Adicionar peça ou terceiro** e preencha **Descrição**, **Tipo** e **Valor previsto**.
8. Confira o quadro **A conta fecha?**.
9. Toque em **Abrir OS**.

![Abertura de serviço rápido](img/os-nova.png)

**Se algo der errado**

- "Para quem é o serviço? Escolha o cliente.", "Diga em poucas palavras o que vai ser feito." ou "Informe o preço combinado com o cliente.": falta preencher.
- "Esse serviço pede um orçamento": passou do limite. Toque em **Montar um orçamento**.
- "Sem Tabela de Custos vigente, as horas entram sem custo.": avise quem cuida dos custos.
- Uma operação sumiu: operação sem **Centro** não é gravada.

## Como acompanhar uma OS

**Para que serve**

Saber em que etapa o serviço está e se ele ainda dá o lucro esperado.

**Passo a passo**

1. Abra a OS.
2. Veja as etapas: Aberta, Em fila, Em execução, Controle de qualidade, Concluída e Entregue.
3. No alto, veja **Margem projetada**, **Progresso**, **Horas** e **Prazo**.
4. Em **Roteiro**, veja cada operação: Pendente, Em andamento, Pausada ou Concluída.
5. No quadro **Orçado × real**, compare o previsto com o gasto. Abra **Como chegamos na projeção** para o detalhe.
6. Em **O que aconteceu**, veja os apontamentos (os registros de início e fim de trabalho), as pausas e as inspeções.
7. O botão principal muda com a situação. Na OS aberta, toque em **Liberar para a fila**. Em fila ou em execução, **Abrir o Modo Operador**. Pausada, **Retomar**. No controle de qualidade, **Inspecionar**. Concluída, **Entregar**.
8. Para o cliente acompanhar, toque em **Enviar link ao cliente**.

![Detalhe de uma ordem de serviço](img/os-detalhe.png)

**Se algo der errado**

- Faixa de parada por quebra: toque em **Ver a manutenção**.
- Aviso de não conformidade na OS: toque em **Ver as NCs**.
- Um botão não aparece: o seu perfil não tem essa permissão.

## Como dar baixa de material e lançar gastos

**Para que serve**

Registrar o que o serviço consumiu, para o custo real ficar certo.

**Passo a passo**

1. Na OS, em **Material do estoque**, escolha o **Item**. Se o item é rastreável (tem controle por lote), escolha o **Lote**.
2. Preencha **Quantidade** e **Lançar em qual custo**.
3. Toque em **Dar baixa**. Para desfazer, use o ícone de estorno.
4. Em **Materiais, terceiros e frete**, compare o orçado com o real e toque em **Lançar** na linha.
5. Para um gasto que não estava previsto, preencha **O que foi gasto**, **Tipo**, **Valor real** e **Justificativa**.
6. Se passar mais de 20% do orçado, responda **Por que passou do orçado?**.

**Se algo der errado**

- "Não tem tudo isso disponível": confira o saldo ou a reserva no estoque.
- "Item rastreável: escolha o lote": selecione o lote.
- "Insumo e ferramenta geral não entram na OS: eles vão contra o centro de trabalho": use **Novo movimento** no [estoque](06-suprimentos.md#como-registrar-um-movimento-de-estoque).
- "Esse consumo já foi estornado.": não há o que desfazer.

## Como pausar, mudar o prazo ou cancelar

**Para que serve**

Registrar o que parou o serviço e manter o prazo verdadeiro.

**Passo a passo para pausar**

1. Na OS em execução, toque em **Pausar**.
2. Em **Por que parou?**, escolha **Falta peça ou material**, **Esperando o cliente**, **Máquina quebrou**, **Falta operador** ou **Outro motivo**.
3. Na falta de peça, informe **Qual item falta (opcional)** e **Quanto precisa**. Isso cria um pedido para as compras.
4. Escreva a **Observação** e toque em **Pausar a OS**.
5. Para voltar, toque em **Retomar**.

**Passo a passo para mudar o prazo**

1. Toque em **Prazo e prioridade**.
2. Mude **Prazo** e **Prioridade** (Baixa, Normal, Alta ou Urgente).
3. Se a data ficar mais tarde, preencha **Motivo da reprogramação**.
4. Toque em **Salvar**.

**Passo a passo para cancelar**

1. Toque em **Cancelar OS**. Só quem tem permissão de cancelar OS consegue.
2. Escreva o **Motivo**, com pelo menos 5 letras.
3. Toque em **Cancelar de vez**. Para desistir, toque em **Manter a OS**.

Cancelar não tem volta.

**Se algo der errado**

- O botão de cancelar não grava: o motivo está curto.

## Como inspecionar, concluir e entregar

**Para que serve**

Garantir que só sai peça conferida e registrar quem recebeu.

**Passo a passo**

1. Na OS em controle de qualidade, toque em **Inspecionar**.
2. Em cada item, digite o **Medido** (o sistema julga sozinho as medidas) ou escolha **Conforme** ou **Não conforme**.
3. Sem plano de inspeção, use **Adicionar item** se precisar.
4. Informe o **Inspetor**.
5. Toque em **Aprovar e concluir**.
6. Se algo falhou, informe **Onde vai ser o retrabalho** e **O que deu errado?** e toque em **Reprovar e abrir retrabalho**. O sistema abre uma não conformidade (NC), que é o registro do problema, e a OS volta para refazer.
7. Com a OS concluída, toque em **Entregar**.
8. Preencha **Quem recebeu**, o **Documento de quem recebeu** e a **Observação**.
9. Toque em **Confirmar entrega**.

**Se algo der errado**

- "Faltam N medidas": preencha todas.
- "Tem uma não conformidade aberta nesta OS": [trate a NC](#como-tratar-uma-não-conformidade) antes de entregar.

## Como ver e imprimir o laudo

**Para que serve**

O laudo é o documento com as medidas da inspeção, os lotes e certificados do material e o termo de garantia.

**Passo a passo**

1. Na OS que já foi inspecionada, toque em **Laudo**.
2. Confira **Cliente e peça**, **Resultado**, **Medições**, **Lotes e certificados de material** e **Termo de garantia**.
3. Toque em **Imprimir**.
4. Toque em **Voltar para a OS**.

![Laudo de inspeção](img/laudo.png)

**Se algo der errado**

- Não há botão **Laudo**: a OS ainda não foi inspecionada.

## O que o cliente vê no link da OS

**Para que serve**

O cliente acompanha o serviço sem precisar ligar.

**Passo a passo do cliente**

1. Abre o link que você enviou.
2. Vê se está "No prazo" ou "Atrasado", as peças prontas e **Por onde seu pedido passou**: Pedido aprovado, Material separado, Na máquina, Inspeção de qualidade, Pronto para entrega e Entregue.
3. Pode pegar a 2ª via em **Boletos**.
4. Depois da entrega, pode tocar em **Ver laudo**, se ele estiver disponível no link, e dar uma nota de 0 a 10 com **Enviar avaliação**.

![Acompanhamento visto pelo cliente](img/portal-os.png)

**Se algo der errado**

- "Este link não vale mais": envie um novo pela OS.

## Como organizar o planejamento

**Para que serve**

Ver quem faz o quê e quando, e se cabe mais serviço.

**Passo a passo**

1. No menu, toque em **Planejamento e Agenda**.
2. Leia **O que pede atenção**.
3. Em **Carga × capacidade**, veja as próximas 8 semanas. As cores mostram até 75%, de 75 a 90%, acima de 90% e máquina parada. Toque numa semana para ver os dias.
4. Em **Fila de produção**, quem gerencia o planejamento arrasta os serviços ou usa as setas. Confira a prévia e toque em **Gravar a fila** ou **Descartar**.
5. **Voltar ao automático** ordena por atraso, prioridade e prazo. A marca "reserva" indica orçamento ainda não confirmado.
6. Em **Paradas programadas**, escolha **Centro**, **De**, **Até** e **Motivo** e toque em **Marcar parada**. A lixeira apaga.
7. Em **Feriados**, informe **Data** e **Descrição**, toque em **Incluir** e depois em **Fechar**.

![Planejamento](img/planejamento.png)

**Se algo der errado**

- "Quando começa?", "Termina antes de começar." ou "Conte o motivo.": corrija os campos da parada.

## Como usar a agenda da oficina

**Para que serve**

Marcar horário de veículo num box. É preciso ter centros de trabalho do tipo **Box / elevador**. Marcar é para quem gerencia a agenda (Administrador, Gerente e Recepção).

**Passo a passo**

1. No menu, toque em **Agenda da oficina**.
2. Escolha **Dia** ou **Semana** e use as setas ou **Hoje**. A agenda vai das 8h às 18h.
3. Toque em **Marcar horário** ou num espaço vazio.
4. Preencha **Placa**, **Veículo** e **Cliente** (**Cadastrado** ou **Avulso**, com nome e telefone).
5. Preencha **Serviço**, **Box**, **Mecânico** (ou "Quem estiver livre"), **Dia**, **Hora**, **Duração** e **Observação**.
6. Toque em **Marcar**.
7. Num horário marcado, use **Confirmar**, **Chegou e abrir OS** (no cliente avulso, **Chegou**), **Não veio** ou **Ver a OS**.

Para desmarcar, toque em **Cancelar agendamento**. Para sair da janela sem mudar nada, toque em **Fechar**.

![Agenda da oficina](img/agenda.png)

**Se algo der errado**

- "Nenhum box cadastrado": toque em **Novo centro de trabalho**. Veja [Custos](05-custos.md#como-cadastrar-um-centro-de-trabalho).
- Horário ocupado, mecânico que não trabalha no box, fora do expediente ou ausente: escolha outro horário ou outra pessoa.
- Habilitação vencida ou sem habilitação: veja [RH](08-maquinas-e-pessoas.md#como-controlar-as-habilitações).

## Como tratar uma não conformidade

**Para que serve**

Uma não conformidade (NC) é um problema de qualidade. Enquanto uma NC ligada à OS estiver sem ação, a entrega fica travada.

**Passo a passo**

1. No menu, toque em **Qualidade**, aba **Não conformidades**. Filtre por situação (Aberta, Em tratamento, Encerrada) ou origem.
2. Para registrar um problema, toque em **Nova NC**. Escolha a **Origem** (Material, Processo, Operador, Projeto ou Fornecedor), escreva **O que aconteceu** e ligue, se quiser, **OS ligada**, **Centro**, **Fornecedor**, **Lote** ou **Operador**. Toque em **Registrar NC**.
3. Para tratar, toque na NC. Preencha **Causa**, **Ação corretiva**, **Responsável** e **Prazo**.
4. Toque em **Salvar tratamento**. A NC fica em tratamento e a OS pode ser entregue.
5. Depois de ver se funcionou, toque em **Encerrar NC** e responda **Sim, foi eficaz** ou **Não resolveu**. Não tem volta.

![Tela de qualidade](img/qualidade.png)

**Se algo der errado**

- "Conte o que aconteceu em uma frase": a descrição está curta.
- "Preencha a causa e a ação corretiva": sem as duas a NC continua aberta.
- **Encerrar NC** apagado: salve o tratamento antes.
- Selo **Recorrente**: houve 3 ou mais NCs em 90 dias no mesmo lugar, pessoa ou fornecedor. Procure a causa de fundo.

## Como criar um plano de inspeção

**Para que serve**

Definir o que o inspetor confere em cada OS de um segmento.

**Passo a passo**

1. Em **Qualidade**, abra **Planos de inspeção** e toque em **Novo plano**.
2. Preencha **Nome** e **Segmento**. Ligue **Exige inspeção** e **Ativo** conforme o caso.
3. Em cada item, preencha **Descrição** e **Tipo** (Dimensional, Visual, Solda ou Checklist).
4. No dimensional, preencha **Nominal** (a medida certa), **Tol. inferior**, **Tol. superior**, **Unidade** e **Instrumento**. Use **Medida de teste** para conferir a faixa.
5. Use **Adicionar item**, as setas e a lixeira para montar a lista.
6. Toque em **Criar plano**. Ao editar, o botão mostra **Salvar como v** e o número da nova versão. As OS antigas continuam com a versão que usaram.

**Se algo der errado**

- "Dê um nome ao plano" ou "Inclua pelo menos um item para o inspetor conferir.": complete o plano.
- "O item N precisa de descrição e da medida nominal": preencha o item indicado.
- "Há item com tolerância inferior acima da superior": confira os sinais de menos e mais.

## Como rastrear um material

**Para que serve**

Mostrar de onde veio o material de uma peça, ou em quais serviços um lote foi usado.

**Passo a passo**

1. Em **Qualidade**, abra **Rastreabilidade**.
2. Escolha **Lote de material** ou **Ordem de serviço**.
3. Escolha na lista ou digite o código.
4. Toque em **Rastrear**.
5. Veja fornecedor, nota fiscal, certificado e ordens. Na OS, há o link **Ver laudo de inspeção**.

**Se algo der errado**

- "Não achamos esse registro": confira o código ou escolha na lista.

## Como registrar uma garantia

**Para que serve**

Tratar o retorno de um cliente com problema num serviço já entregue.

**Passo a passo**

1. Em **Qualidade**, abra **Garantias** e toque em **Registrar garantia**.
2. Escolha a **OS entregue** e escreva o **Relato do cliente**.
3. Toque em **Registrar**.
4. Depois de analisar, toque em **Decidir**, escolha **Procedente** (defeito nosso) ou **Improcedente**, escreva a **Análise** e toque em **Registrar decisão**.
5. Se for procedente, o ProMEC abre uma OS de garantia sem cobrança.

**Se algo der errado**

- "Essa OS já passou dos ... dias de garantia": atenda como serviço novo, com orçamento.
- "Escolha se a garantia é procedente ou não.": marque uma opção.
