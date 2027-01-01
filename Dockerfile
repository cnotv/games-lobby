ARG NODE_VERSION=20.18.1
FROM node:${NODE_VERSION}-alpine AS build

WORKDIR /usr/src/app

COPY . .

# Vite inlines these at build time, so they have to exist before `pnpm build`, not at run time
ARG VITE_SENTRY_DSN
# Git sha: names the Sentry release the uploaded maps and the runtime events share
ARG VITE_SENTRY_RELEASE

# The Strudel editor makes the production build exceed node's default 2 GB heap
ENV NODE_OPTIONS=--max-old-space-size=4096

# Build secrets never land in an image layer. When one is missing the plugin skips the upload.
# The maps are deleted afterwards so the image never serves them.
RUN --mount=type=secret,id=sentry_auth_token \
    --mount=type=secret,id=sentry_org \
    --mount=type=secret,id=sentry_project \
    npm install -g pnpm@9 && pnpm install \
    && export SENTRY_AUTH_TOKEN="$(cat /run/secrets/sentry_auth_token 2>/dev/null || true)" \
    && export SENTRY_ORG="$(cat /run/secrets/sentry_org 2>/dev/null || true)" \
    && export SENTRY_PROJECT="$(cat /run/secrets/sentry_project 2>/dev/null || true)" \
    && pnpm build \
    && pnpm build:compare \
    && find dist -name '*.map' -delete

FROM caddy:2-alpine

COPY --from=build /usr/src/app/dist /srv
COPY --from=build /usr/src/app/src/compare/dist /srv-compare/__compare
COPY Caddyfile /etc/caddy/Caddyfile

EXPOSE 3000
