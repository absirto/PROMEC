# Site do ProMEC (React + Vite, instalável como aplicativo). Contexto: a raiz do repositório.
#   docker build -f deploy/web.Dockerfile -t promec-web .
FROM node:22-alpine AS montagem

WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/motor/package.json packages/motor/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci -w @promec/motor -w @promec/web --no-audit --no-fund && npm cache clean --force

# O site compila o motor a partir do código e lê as cores em docs/design.
COPY packages/motor packages/motor
COPY docs/design/tailwind.promec.js docs/design/promec-tokens.css docs/design/
COPY apps/web apps/web
RUN npm run build -w @promec/web

FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=montagem /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
