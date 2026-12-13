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
# 보일 소셜 로그인 버튼(google,naver). 비우면 버튼이 없다. auth에 키를 넣은 뒤에 켠다.
ARG VITE_SOCIAL_PROVIDERS=
ENV VITE_SOCIAL_PROVIDERS=$VITE_SOCIAL_PROVIDERS
ARG VITE_CHAT_MULTI_CONVERSATIONS=false
ENV VITE_CHAT_MULTI_CONVERSATIONS=$VITE_CHAT_MULTI_CONVERSATIONS
ARG VITE_ENABLE_ADMIN=
ENV VITE_ENABLE_ADMIN=$VITE_ENABLE_ADMIN
# Turnstile 사이트 키(공개 값). 비우면 사람 확인을 건너뛴다.
ARG VITE_TURNSTILE_SITE_KEY=
ENV VITE_TURNSTILE_SITE_KEY=$VITE_TURNSTILE_SITE_KEY
RUN pnpm run lint && pnpm run build && pnpm run check:bundle

FROM ghcr.io/nginx/nginx-unprivileged:1.30.7-alpine3.24@sha256:0c53a1f2890c3526bfd201440f0fd3970e5b78f80630f58284aad0d34b5ec7bd AS runtime
USER root
RUN apk upgrade --no-cache zlib libexpat
USER 101:101
# 백엔드 주소. compose 서비스 이름이 기본이고 실행 환경변수로 바꾼다.
ENV AUTH_UPSTREAM=http://ureka-auth:8080 \
    CHAT_UPSTREAM=http://ureka-chat:8080 \
    CONTENT_UPSTREAM=http://ureka-content:8080 \
    OPS_UPSTREAM=http://ureka-ops:8080 \
    NGINX_RESOLVER=127.0.0.11
# 시작할 때 envsubst가 만드는 설정을 /tmp에 쓴다. 쿠버네티스에서는 루트 파일 시스템이 읽기 전용이고 /tmp만 쓸 수 있다.
# nginx.conf가 /tmp의 설정을 읽게 하고, 이미지 기본 default.conf는 지운다(읽히지 않게).
ENV NGINX_ENVSUBST_OUTPUT_DIR=/tmp
USER root
RUN sed -i 's#include /etc/nginx/conf.d/\*.conf;#include /tmp/*.conf;#' /etc/nginx/nginx.conf \
    && grep -q 'include /tmp/\*.conf;' /etc/nginx/nginx.conf \
    && rm -f /etc/nginx/conf.d/default.conf
USER 101:101
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY nginx/proxy-common.inc /etc/nginx/snippets/proxy-common.inc
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
