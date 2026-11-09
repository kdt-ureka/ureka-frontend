FROM node:24.17.0-alpine AS build
WORKDIR /app
# package.json의 packageManager와 같은 pnpm을 쓴다.
RUN npm install -g pnpm@10.28.0
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile
COPY . .
ARG VITE_API_BASE_URL=
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ARG VITE_ENABLE_PREVIEW_FEATURES=
ENV VITE_ENABLE_PREVIEW_FEATURES=$VITE_ENABLE_PREVIEW_FEATURES
RUN pnpm run lint && pnpm run build && pnpm run check:bundle

FROM ghcr.io/nginx/nginx-unprivileged:1.30.6-alpine3.24@sha256:44e74ca483234093081138b6d7b6f561d55557756a2deefc3a5056148defeb99 AS runtime
USER root
RUN apk upgrade --no-cache zlib expat libexpat
USER 101:101
# 백엔드 주소. compose 서비스 이름이 기본이고 실행 환경변수로 바꾼다.
ENV AUTH_UPSTREAM=http://ureka-auth:8080 \
    CHAT_UPSTREAM=http://ureka-chat:8080 \
    CONTENT_UPSTREAM=http://ureka-content:8080 \
    OPS_UPSTREAM=http://ureka-ops:8080 \
    NGINX_RESOLVER=127.0.0.11
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY nginx/proxy-common.inc /etc/nginx/conf.d/proxy-common.inc
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
