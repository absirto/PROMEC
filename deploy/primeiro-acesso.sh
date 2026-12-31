#!/bin/sh
# Cria (ou devolve ao estado original) a empresa de demonstração, Usinagem Joinville, no banco de produção.
# A senha dos usuários é digitada aqui, não aparece na tela e não fica gravada em arquivo nenhum.
# Rode no servidor, com os contêineres no ar:  sh deploy/primeiro-acesso.sh
set -eu
cd "$(dirname "$0")/.."

trap 'stty echo 2>/dev/null || true' EXIT INT TERM

printf 'Senha para os usuários da empresa de demonstração (8 caracteres ou mais): '
stty -echo
read -r SEED_SENHA
stty echo
printf '\nRepita a senha: '
stty -echo
read -r REPETIDA
stty echo
printf '\n'

if [ "$SEED_SENHA" != "$REPETIDA" ]; then
  echo 'As duas senhas não conferem. Nada foi criado.' >&2
  exit 1
fi
if [ "${#SEED_SENHA}" -lt 8 ]; then
  echo 'A senha precisa ter 8 caracteres ou mais. Nada foi criado.' >&2
  exit 1
fi

export SEED_SENHA
docker compose -f docker-compose.prod.yml exec -T -e SEED_SENHA api npm run seed
