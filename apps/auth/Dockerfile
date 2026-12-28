# syntax=docker/dockerfile:1.7
# Build from the repository root: docker build -f apps/auth/Dockerfile .
FROM node:24.21.0-alpine@sha256:ebfe2f90462722a7a4de65e91990e97fe0d401c70e0e762c5b53302f905ec1c1 AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml postcss.config.js tsconfig*.json ./
COPY packages/ui ./packages/ui
COPY packages/web-auth ./packages/web-auth
COPY packages/identity ./packages/identity
COPY apps/auth ./apps/auth
RUN pnpm install --frozen-lockfile --filter "@ctx9/auth-app..." \
    && pnpm --filter "@ctx9/auth-app..." build \
    && cp -R apps/auth/.next/static apps/auth/.next/standalone/apps/auth/.next/static

FROM node:24.21.0-alpine@sha256:ebfe2f90462722a7a4de65e91990e97fe0d401c70e0e762c5b53302f905ec1c1
RUN apk upgrade --no-cache \
    && rm -rf /usr/local/lib/node_modules /usr/local/bin/corepack /usr/local/bin/npm /usr/local/bin/npx
COPY --from=build /app/apps/auth/.next/standalone /app
COPY --from=build /app/apps/auth/src/server /app/apps/auth/src/server
COPY --from=build /app/apps/auth/migrations /app/apps/auth/migrations
WORKDIR /app/apps/auth
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=8080
USER 10001:10001
EXPOSE 8080
CMD ["node", "server.js"]
