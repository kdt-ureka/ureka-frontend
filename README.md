# ureka-frontend

> 공통 기준 문서(요구사항·API 계약·ERD·아키텍처·개발 규칙)는 [kdt-ureka/ureka-docs](https://github.com/kdt-ureka/ureka-docs)에 있습니다. 이 저장소 문서와 다르면 ureka-docs가 기준입니다. Docker 등 공통 가이드는 [ureka-docs/guides](https://github.com/kdt-ureka/ureka-docs/tree/main/guides)를 봅니다.

Ureka 사용자 화면입니다. 회원가입·로그인, 약관, 페르소나(OTT·장르·시기), 채팅 추천, 검색, 마이페이지, 탈퇴까지 `ureka_API명세서_v1.0` 기준으로 실제 백엔드(ureka-auth, ureka-chat, ureka-content)에 붙습니다.

React 18 · TypeScript 5.6 · Vite 8 · React Router 7 · TanStack Query · react-hook-form + zod · Zustand. 화면 확인은 Storybook, 검사는 Vitest·Playwright·ESLint·Prettier를 씁니다. Node.js 24와 pnpm을 사용합니다(`corepack enable` 또는 `npm i -g pnpm`).

관리자는 마이페이지의 **계정 설정 → 관리자** 항목으로 장애 목록에 들어갑니다. 관리자 역할과 관리자 빌드가 켜진 경우에만 보입니다. CN에 전달할 제한 경로와 공개 공지 예외는 [관리자 진입·외부 접근 제한 가이드](docs/admin-entry-and-access.md)에 정리했습니다.

## 로컬 개발

개발 서버는 가짜 데이터를 쓰지 않습니다. 백엔드 세 서비스와 추천 서비스가 떠 있어야 합니다. 띄우는 방법은 `kdt-ureka/ureka-local` README와 [개발 시작 가이드](https://github.com/kdt-ureka/ureka-docs/blob/main/guides/dev-start.md)에 있습니다.

```sh
cp .env.example .env
pnpm install --frozen-lockfile
pnpm dev
```

개발 주소: http://localhost:5173

- `VITE_API_BASE_URL`이 비어 있으면 Vite 프록시(`src/app/api/devProxy.ts`)가 `/api/auth/*`→8081, `/api/chat/*`→8082, `/api/content/*`→8083, `/api/admin/*`→8084로 보냅니다. 각 레포 README의 로컬 포트와 같습니다.
- 가입 인증 메일은 Mailpit(http://localhost:8025)에서 봅니다.
- msw 3은 TypeScript 5.9 이상을 peer로 적지만 레포 기준 TypeScript 5.6에서 검사·빌드·테스트가 통과합니다. 그래서 `.npmrc`에 `strict-peer-dependencies=false`를 두었고, 설치 때 peer 경고는 무시해도 됩니다.
- 개발 서버는 `Ctrl+C`로 종료합니다.

## 가짜 데이터(MSW)는 어디서 쓰나

Storybook, `pnpm test`, `pnpm e2e` 안에서만 씁니다. 개발 서버와 운영 빌드에는 들어가지 않습니다(`pnpm check:bundle`이 확인).

```sh
pnpm storybook        # http://localhost:6006 — 왼쪽 Pages에서 전체 화면
```

가짜 계정은 `ureka` / `ureka12345`, 이메일 인증 코드는 `123456`입니다. 실제 백엔드에는 이 계정이 없으니 가입부터 합니다.

## 검증

```sh
pnpm lint
pnpm typecheck
pnpm test                 # Vitest 560개
pnpm build
pnpm check:bundle     # 운영 빌드에 가짜 API·시연 화면이 없는지
pnpm e2e              # Playwright, 가짜 API를 켠 개발 서버를 직접 띄움 (처음은 pnpm exec playwright install chromium)
pnpm e2e:live         # Playwright, 실제 백엔드가 떠 있을 때
```

## 시연 화면

요구사항에서 Won't인 숏츠, 평가, Top 10, 에디터 추천, 소셜 로그인 버튼은 개발 서버에서만 보이고 운영 빌드에서 빠집니다. 시연 배포에 넣으려면 `VITE_ENABLE_PREVIEW_FEATURES=true`로 빌드합니다. 자세한 결정은 `docs/temporary-decisions.md`에 있습니다.

## 관리자 화면 빌드

관리자 화면은 시연 화면과 별도로 `VITE_ENABLE_ADMIN=true`일 때 운영 번들에 포함됩니다. 개발 서버에서는 두 화면 모두 사용할 수 있습니다. 운영 기본값은 둘 다 꺼짐입니다.

| 빌드 값                             | 관리자 화면 | 숏츠·평가 등 시연 화면 |
| ----------------------------------- | ----------- | ---------------------- |
| 둘 다 생략                          | 제외        | 제외                   |
| `VITE_ENABLE_ADMIN=true`            | 포함        | 제외                   |
| `VITE_ENABLE_PREVIEW_FEATURES=true` | 제외        | 포함                   |
| 둘 다 `true`                        | 포함        | 포함                   |

관리자 화면만 포함한 운영 빌드는 다음과 같습니다.

```sh
VITE_ENABLE_ADMIN=true VITE_ENABLE_PREVIEW_FEATURES=false pnpm build
VITE_ENABLE_ADMIN=true VITE_ENABLE_PREVIEW_FEATURES=false pnpm check:bundle
docker build --build-arg VITE_ENABLE_ADMIN=true --build-arg VITE_ENABLE_PREVIEW_FEATURES=false -t ureka-frontend:admin .
```

이 값은 빌드 시 결정됩니다. 이미 만든 컨테이너에 실행 환경변수만 추가하면 화면이 생기지 않으며 이미지를 다시 빌드해야 합니다. CI 배포 이미지(ECR에 게시하는 이미지)는 `VITE_ENABLE_ADMIN=true`로 빌드해 관리자 화면을 포함합니다. 시연 화면은 포함하지 않습니다. kind 반영은 클라우드 네이티브 담당이 진행합니다.

`/admin/incidents`에서 장애를 등록·수정하고 사용자 공지를 켜거나 끕니다. 발생 시각을 모르면 비워 둘 수 있으며 API에 `null`로 보냅니다. 현재 `/admin`의 첫 화면인 감지 알림과 상태 변경·복구·메모 API는 별도 구현 범위이므로, 공지 확인은 장애 목록으로 직접 들어갑니다.

화면 포함 여부와 접근 권한은 별개입니다. 실제 API는 서버에서 ADMIN 권한을 검사하며 비회원 401·일반 회원 403을 유지합니다. 실제 관리자 계정·kind 배너 표시와 해제는 배포 후 별도로 확인해야 합니다.

## Docker

```sh
docker build -t ureka-frontend:local .
docker run --rm -p 127.0.0.1:3000:8080 ureka-frontend:local
curl -fsS http://localhost:3000/healthz
```

- 컨테이너 안 포트는 8080, 호스트 포트는 3000입니다.
- nginx(`nginx/default.conf.template`)가 `/api/auth/`, `/api/chat/`, `/api/content/`, `/api/admin/`을 백엔드로 넘깁니다. 대상은 `AUTH_UPSTREAM`, `CHAT_UPSTREAM`, `CONTENT_UPSTREAM`, `OPS_UPSTREAM` 환경변수이고 기본값은 compose 서비스 이름(`http://ureka-auth:8080` 등)입니다. 단독으로 띄우면 API 호출은 502가 납니다.
- 전체 서비스를 함께 띄우는 compose는 `kdt-ureka/ureka-local/docker/compose.yml`에 있습니다.
- `VITE_` 값은 빌드에 박히므로 바꾸면 이미지를 다시 빌드합니다.

## 구조

- `src/app`: 라우터, 세션 복원, API 클라이언트(`api/contract.ts`에 백엔드 계약)
- `src/features`: 화면별 기능(auth, persona, chat, search, mypage, admin)
- `src/components`: atoms → molecules → organisms, Figma 토큰은 `src/styles`
- `src/mocks`: Storybook·테스트용 가짜 API
- `src/stories`, `.storybook`: Storybook 페이지
- `e2e`, `e2e-live`: Playwright
- `docs/local-guide.md`: 실행·검사 상세, `docs/temporary-decisions.md`: 임시 결정, `UREKA_HANDOFF.md`: 인계 메모

## 협업 및 배포 원칙

- 작업 브랜치 → PR → main을 사용하며 develop 브랜치는 두지 않습니다.
- dev/prod는 GitOps 환경별 설정으로 구분합니다.
- main 병합은 prod 배포를 뜻하지 않습니다.
- 실제 Kubernetes 배포는 아직 구성하지 않았습니다.
