#!/bin/sh
# Cadastra uma empresa real, sem dados de exemplo, com o primeiro administrador, no banco de produção.
# A senha é digitada aqui, não aparece na tela e não fica gravada em arquivo nenhum.
# Rode no servidor, com os contêineres no ar:  sh deploy/criar-empresa.sh
set -eu
cd "$(dirname "$0")/.."

if [ ! -t 0 ]; then
  echo 'Este comando pergunta os dados e a senha, por isso precisa de um terminal. Nada foi criado.' >&2
  exit 1
fi

trap 'stty echo 2>/dev/null || true' EXIT INT TERM

printf 'Nome da empresa: '
read -r EMPRESA_NOME
printf 'Nome do administrador: '
read -r EMPRESA_ADMIN_NOME
printf 'E-mail do administrador (é o login): '
read -r EMPRESA_ADMIN_EMAIL

if [ -z "$EMPRESA_NOME" ] || [ -z "$EMPRESA_ADMIN_NOME" ]; then
  echo 'Informe o nome da empresa e o nome do administrador. Nada foi criado.' >&2
  exit 1
fi
case "$EMPRESA_ADMIN_EMAIL" in
  ?*@?*.?*) ;;
  *)
    echo 'Informe um e-mail válido para o administrador, como nome@empresa.com.br. Nada foi criado.' >&2
    exit 1
    ;;
esac

printf 'Senha do administrador para o primeiro acesso (8 caracteres ou mais): '
stty -echo
read -r EMPRESA_ADMIN_SENHA
stty echo
printf '\nRepita a senha: '
stty -echo
read -r REPETIDA
stty echo
printf '\n'

if [ "$EMPRESA_ADMIN_SENHA" != "$REPETIDA" ]; then
  echo 'As duas senhas não conferem. Nada foi criado.' >&2
  exit 1
fi
if [ "${#EMPRESA_ADMIN_SENHA}" -lt 8 ]; then
  echo 'A senha precisa ter 8 caracteres ou mais. Nada foi criado.' >&2
  exit 1
fi

printf 'Criar a empresa "%s" com o administrador %s (%s)? Digite s para confirmar: ' "$EMPRESA_NOME" "$EMPRESA_ADMIN_NOME" "$EMPRESA_ADMIN_EMAIL"
read -r CONFIRMA
if [ "$CONFIRMA" != 's' ] && [ "$CONFIRMA" != 'S' ]; then
  echo 'Cadastro cancelado. Nada foi criado.' >&2
  exit 1
fi

export EMPRESA_NOME EMPRESA_ADMIN_NOME EMPRESA_ADMIN_EMAIL EMPRESA_ADMIN_SENHA
docker compose -f docker-compose.prod.yml exec -T \
  -e EMPRESA_NOME -e EMPRESA_ADMIN_NOME -e EMPRESA_ADMIN_EMAIL -e EMPRESA_ADMIN_SENHA \
  api npm run --silent empresa:criar
