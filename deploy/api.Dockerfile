# API do ProMEC (NestJS + Prisma). Contexto: a raiz do repositório.
#   docker build -f deploy/api.Dockerfile -t promec-api .
FROM node:22-alpine

# O Prisma precisa do OpenSSL para falar com o PostgreSQL.
RUN apk add --no-cache openssl

WORKDIR /app

# Primeiro só os manifestos: a instalação fica em cache enquanto as dependências não mudam.
COPY package.json package-lock.json ./
COPY packages/motor/package.json packages/motor/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci -w @promec/motor -w @promec/api --no-audit --no-fund && npm cache clean --force

COPY packages/motor packages/motor
COPY apps/api apps/api
RUN npm run build -w @promec/motor \
 && npm run prisma:generate -w @promec/api \
 && npm run build -w @promec/api

# Sem avisos de versão nova: nem o Prisma nem o npm consultam nada fora em produção.
ENV NODE_ENV=production \
    PORT=3333 \
    CHECKPOINT_DISABLE=1 \
    NPM_CONFIG_UPDATE_NOTIFIER=false
EXPOSE 3333

WORKDIR /app/apps/api
USER node

# Aplica as migrações pendentes e sobe a API. Migração que falha derruba o contêiner, e o erro fica no log.
CMD ["sh", "-c", "/app/node_modules/.bin/prisma migrate deploy && exec node dist/main.js"]
