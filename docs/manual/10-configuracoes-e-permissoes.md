# Configurações e permissões

Para quem administra o ProMEC na empresa.

Criar e alterar usuários e perfis é para quem tem permissão de gerenciar usuários (nos perfis padrão, só o Administrador). Mudar os encargos exige gerenciar as configurações.

## Sumário

- [De onde vem o primeiro administrador](#de-onde-vem-o-primeiro-administrador)
- [Como criar um usuário](#como-criar-um-usuário)
- [Como redefinir uma senha ou tirar um acesso](#como-redefinir-uma-senha-ou-tirar-um-acesso)
- [Como ajustar um perfil](#como-ajustar-um-perfil)
- [Os perfis que já vêm prontos](#os-perfis-que-já-vêm-prontos)
- [Como ver o histórico de alterações](#como-ver-o-histórico-de-alterações)
- [Como ajustar os encargos por vínculo](#como-ajustar-os-encargos-por-vínculo)

## De onde vem o primeiro administrador

**Para que serve**

Uma empresa nova no ProMEC nasce vazia, com uma pessoa só: o primeiro administrador. É ele quem cria os outros acessos.

**Passo a passo**

1. Quem instala o ProMEC cadastra a empresa e o primeiro administrador, com um e-mail e uma senha de primeiro acesso.
2. O administrador entra com esse e-mail e essa senha.
3. O sistema pede uma senha nova, que só ele conhece. Veja em [Primeiros passos](01-primeiros-passos.md#como-criar-a-sua-senha-no-primeiro-acesso-ou-trocar-a-senha).
4. Depois ele cria os outros usuários, como explicado abaixo.

A empresa começa sem clientes, centros de trabalho e Tabela de Custos. O painel avisa que falta publicar a Tabela de Custos. Veja como em [Custos](05-custos.md).

**Se algo der errado**

- O primeiro administrador perdeu a senha e não há outro administrador: fale com quem instalou o ProMEC.

## Como criar um usuário

**Para que serve**

Cada pessoa precisa do seu próprio acesso. Senha dividida apaga o rastro de quem fez o quê.

**Passo a passo**

1. No menu, abra **Configurações** e toque em **Usuários e perfis**.
2. Toque em **Novo usuário**.
3. Preencha **Nome**, **E-mail** (é o login) e **Perfil**.
4. Em **Funcionário vinculado**, ligue a pessoa ao cadastro dela. Isso associa os apontamentos (registros de trabalho) do Modo Operador.
5. Toque em **Criar usuário**.
6. Copie a **Senha provisória** com **Copiar** e entregue à pessoa. Ela aparece uma única vez.
7. Toque em **Já anotei**.

![Usuários do sistema](img/usuarios.png)

**Se algo der errado**

- "Como essa pessoa se chama?", "Informe um e-mail válido." ou "Escolha o perfil.": complete.
- "Não deu para copiar sozinho.": a senha fica selecionada. Use Ctrl+C.

## Como redefinir uma senha ou tirar um acesso

**Para que serve**

Ajudar quem esqueceu a senha e bloquear quem saiu da empresa.

**Passo a passo**

1. Na aba **Usuários**, toque no lápis da pessoa.
2. Para a senha, toque em **Redefinir senha** duas vezes (a segunda confirma) e entregue a provisória.
3. Para tirar o acesso, desligue **Ativo** e toque em **Salvar**.

O e-mail não muda. Para trocar, crie outro usuário e deixe o antigo como inativo.

**Se algo der errado**

- "Somente leitura": o seu perfil não gerencia usuários.

## Como ajustar um perfil

**Para que serve**

O perfil é o conjunto de permissões de quem faz o mesmo trabalho.

**Passo a passo**

1. Abra a aba **Perfis**. Toque no lápis ou em **Novo perfil**.
2. Preencha **Nome do perfil** (nos perfis padrão o nome não muda).
3. Marque **Visualizar** ou **Gerenciar** em cada módulo. Gerenciar já inclui visualizar. Quem não visualiza não vê o item no menu.
4. Em **Permissões sensíveis**, ligue uma a uma só para quem precisa: ver custo-hora, editar margem, aprovar desconto, publicar a Tabela de Custos, cancelar OS, estornar baixas, aprovar pedido de compra e ver salários.
5. Toque em **Salvar perfil** ou **Criar perfil**. A mudança vale para todos que usam o perfil.

**Se algo der errado**

- "Dê um nome ao perfil.": preencha o nome.

## Os perfis que já vêm prontos

| Perfil | O que faz |
|---|---|
| Administrador | Tudo. |
| Gerente | Tudo, menos gerenciar usuários. |
| Orçamentista | Orçamentos, oportunidades, cadastros e planejamento. Vê o custo-hora, os painéis e outras áreas sem alterar. |
| Produção/Técnico | Modo Operador, qualidade e manutenção. Vê OS, planejamento, agenda, estoque, cadastros e RH. |
| Compras | Compras e estoque. Vê cadastros, OS, qualidade e planejamento. |
| Financeiro | Financeiro, com estorno. Vê salários, custos, orçamentos, OS, compras e indicadores. |
| Recepção | Agenda, cadastros e oportunidades. Vê orçamentos e OS. |

As permissões podem ter sido ajustadas na sua empresa. Confira na aba **Perfis**.

## Como ver o histórico de alterações

**Para que serve**

Saber quem mudou o quê e quando.

**Passo a passo**

1. No menu, abra **Configurações** e toque em **Histórico de alterações**.
2. Filtre em **O que mudou**, **Código ou ID**, **Quem fez**, **De** e **Até**.
3. Toque num registro para ver o **Antes** e o **Depois**.
4. Toque em **Limpar filtros** para ver tudo.

Algumas telas (orçamento, OS, Tabela de Custos e título) têm o atalho **Histórico de alterações**.

![Histórico de alterações](img/auditoria.png)

**Se algo der errado**

- "Nada registrado com esses filtros": aumente o período ou tire um filtro.
- Só aparece parte da lista: use os filtros para chegar ao que procura.

## Como ajustar os encargos por vínculo

**Para que serve**

Encargos são INSS, FGTS, férias, 13º e afins, calculados sobre o salário. Eles entram no custo das pessoas e, por isso, no custo-hora.

**Passo a passo**

1. No menu, abra **Configurações** e toque em **Empresa e parâmetros**.
2. Em **Encargos por vínculo**, mude o percentual de CLT, Horista, PJ ou Sócio. A tela mostra o exemplo para um salário de R$ 5.000.
3. Toque em **Salvar encargos**.

![Encargos por vínculo](img/parametros.png)

Por enquanto, esta tela tem só os encargos.

**Se algo der errado**

- "Use valores entre 0% e 100%.": corrija o valor.
- "Só quem gerencia as configurações pode mudar estes valores.": peça a quem tem a permissão.
