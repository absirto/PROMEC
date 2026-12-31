# Publicação em produção

O ProMEC sobe em três contêineres: o banco (PostgreSQL 16), a API e o site. Só o site abre porta, e só para o
próprio servidor (`127.0.0.1:PORTA_WEB`). Na frente fica o nginx do servidor, que cuida do endereço público e
do HTTPS. Sem HTTPS o navegador não deixa instalar o aplicativo.

| Arquivo | Para que serve |
|---|---|
| `docker-compose.prod.yml` | Os três contêineres e o volume `dados`, com os dados do banco |
| `deploy/api.Dockerfile` | Imagem da API: compila o motor e a API e aplica as migrações ao subir |
| `deploy/web.Dockerfile` | Imagem do site: compila as telas e entrega com nginx |
| `deploy/nginx.conf` | nginx de dentro do contêiner do site: telas, `/api` e o que pode ficar guardado no navegador |
| `deploy/env.exemplo` | Modelo do `.env` do servidor |
| `deploy/criar-empresa.sh` | Cadastra uma empresa real, vazia, com o primeiro administrador |
| `deploy/primeiro-acesso.sh` | Cria a empresa de demonstração com a senha que você digitar |

## Primeira instalação

No servidor, com Docker e nginx instalados:

```bash
git clone <endereço do repositório> promec-erp
cd promec-erp
cp deploy/env.exemplo .env
```

Gere os três segredos no próprio servidor. Eles vão direto para o `.env` e não aparecem na tela:

```bash
sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 24)|; s|^JWT_SECRET=.*|JWT_SECRET=$(openssl rand -hex 48)|; s|^PORTAL_SECRET=.*|PORTAL_SECRET=$(openssl rand -hex 48)|" .env
chmod 600 .env
```

Abra o `.env`, troque `ENDERECO` pelo endereço público (com `https://`, sem barra no fim) e confira se a
`PORTA_WEB` está livre. Depois suba:

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

A API aplica sozinha as migrações do banco toda vez que sobe. Confira com
`docker compose -f docker-compose.prod.yml ps`: os três devem ficar como `healthy` ou `running`.

No nginx do servidor, aponte o endereço para a porta do site:

```nginx
location / {
    proxy_pass http://127.0.0.1:8540;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_read_timeout 120s;
}
```

A API conta com dois proxies na frente dela (o nginx do servidor e o do contêiner) para saber o endereço de
quem acessa, que entra no registro de aceite do portal e no limite de pedidos por minuto. Se houver mais um
na frente, como uma CDN, ponha `PROXIES=3` no `.env`.

## Primeiro acesso

O banco nasce vazio, sem nenhuma empresa e sem ninguém para entrar. Há dois comandos, e um não mexe no que o
outro criou. Os dois rodam no servidor, na pasta do sistema, com os contêineres no ar.

### Empresa real

Para cadastrar a empresa de um cliente, vazia, com o primeiro administrador:

```bash
sh deploy/criar-empresa.sh
```

O comando pergunta o nome da empresa, o nome e o e-mail do administrador (o e-mail é o login) e a senha, duas
vezes, sem mostrar na tela. Antes de criar, mostra os dados e pede confirmação. A senha vai para o contêiner
da API por variável de ambiente: não fica em arquivo nem aparece na linha de comando.

A empresa nasce só com os perfis padrão, os parâmetros padrão e o administrador. Não tem cliente, centro de
trabalho, custo fixo nem Tabela de Custos. O painel abre avisando que falta publicar a Tabela de Custos; o
caminho está no manual de [Custos](manual/05-custos.md).

A senha digitada vale para o primeiro acesso. Ao entrar, o administrador escolhe a senha definitiva, com 10
caracteres ou mais, número, letra maiúscula e minúscula. Os outros usuários ele mesmo cria, em
**Configurações**, **Usuários e perfis**.

Se algo der errado:

- "O e-mail ... já é usado por um acesso do ProMEC.": cada e-mail entra em uma empresa só. Use outro e-mail.
- "Este comando ... precisa de um terminal.": rode direto no terminal do servidor, não por outro programa.
- "As duas senhas não conferem." ou "A senha precisa ter 8 caracteres ou mais.": rode de novo.

Em todos esses casos nada é criado. Cada vez que chega ao fim, o comando cria uma empresa nova, e não há
comando para apagar empresa: confira os dados antes de confirmar.

### Empresa de demonstração

Para entrar e ver tudo funcionando com dados de exemplo, crie a Usinagem Joinville:

```bash
sh deploy/primeiro-acesso.sh
```

O comando pede a senha duas vezes, sem mostrar na tela, e no fim diz com qual e-mail entrar. Rodar de novo
devolve a empresa de demonstração ao estado original e troca a senha.

## Servidor pequeno: monte as imagens em outra máquina

Compilar o sistema pede mais de 1 GB de memória. Em servidor apertado, ou dividido com outros sistemas, monte
as imagens na máquina de desenvolvimento e envie prontas:

```bash
docker build -f deploy/api.Dockerfile -t promec-api .
docker build -f deploy/web.Dockerfile -t promec-web .
docker save promec-api promec-web | gzip | ssh usuario@servidor 'gunzip | docker load'
```

Antes de enviar, dá para conferir as imagens na própria máquina: suba o conjunto com um `.env` de ensaio e
rode os testes do aplicativo instalável contra ele:

```bash
PWA_URL=http://localhost:8540 npx playwright test -c playwright.pwa.config.ts
```

O comando roda dentro de `apps/web`. Depois de publicar, o mesmo comando confere o endereço público: troque
o `PWA_URL` por ele. São testes de leitura, que não gravam nada.

No servidor, atualize a pasta e suba sem compilar:

```bash
git pull
docker compose -f docker-compose.prod.yml up -d --no-build
```

## Atualizar

Faça a cópia do banco (abaixo), atualize a pasta com `git pull` e suba de novo, com `--build` ou com as
imagens enviadas. Quem está com o aplicativo aberto recebe o aviso "Há uma versão nova" e escolhe quando
atualizar. Se a API não subir, o motivo está em `docker compose -f docker-compose.prod.yml logs api`.

## Cópia do banco

```bash
docker compose -f docker-compose.prod.yml exec -T db pg_dump -U promec promec | gzip > promec-$(date +%F).sql.gz
```

Para restaurar em um banco vazio:

```bash
gunzip -c promec-AAAA-MM-DD.sql.gz | docker compose -f docker-compose.prod.yml exec -T db psql -U promec promec
```

## Voltar atrás

Volte a pasta para a versão anterior (`git checkout <versão>`), monte as imagens dela e suba de novo. Uma
migração já aplicada não se desfaz sozinha: se a versão nova mudou o banco, restaure a cópia feita antes de
atualizar.

Nunca use `docker compose down -v` em produção: o `-v` apaga o volume com os dados do banco.
