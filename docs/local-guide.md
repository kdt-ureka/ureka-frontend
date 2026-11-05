# 로컬 사용 가이드

프로젝트 위치는 `~/Desktop/projects/kdt-ureka/ureka-frontend`다. 아래 명령은 모두 이 폴더에서 실행한다.

## 처음 한 번

Node 24와 npm이 필요하다.

```bash
cd ~/Desktop/projects/kdt-ureka/ureka-frontend
corepack enable
npm ci --legacy-peer-deps
```

## 무엇을 쓸까

| 하고 싶은 일                 | 명령                               | 주소                   |
| ---------------------------- | ---------------------------------- | ---------------------- |
| 화면을 하나씩 보기           | `npm run storybook`                | http://localhost:6006  |
| 앱을 실제 백엔드와 눌러 보기 | `npm run dev`                      | 터미널의 `Local:` 주소 |
| 코드 동작 자동 검사          | `npm test`                         | 없음                   |
| 브라우저 흐름 자동 검사      | `npm run e2e`                      | 없음                   |
| 커밋 전 전체 검사            | 아래 [커밋 전 검사](#커밋-전-검사) | 없음                   |

## 앱 실행

`npm run dev`는 가짜 데이터를 쓰지 않는다. 실제 백엔드가 떠 있어야 한다. 순서는 [실제 백엔드와 연결](#실제-백엔드와-연결)에 있다.

가짜 데이터(MSW)는 Storybook, `npm test`, `npm run e2e` 안에서만 쓴다. 가짜 계정은 아이디 `ureka`, 비밀번호 `ureka12345`, 가입 인증 코드 `123456`이다.

## Storybook

```bash
npm run storybook
```

| 왼쪽 메뉴                         | 내용                                          |
| --------------------------------- | --------------------------------------------- |
| `Pages`                           | 전체 화면 19개. 실제 라우터와 가짜 API로 동작 |
| `Atoms`, `Molecules`, `Organisms` | 공통 컴포넌트                                 |

위쪽 도구에서 다크와 라이트를 바꿀 수 있다. 다른 스토리를 눌렀다가 돌아오면 가짜 데이터가 처음 상태로 돌아간다.

채팅 실패 상황은 미리보기 iframe의 Console에서 값을 넣고 스토리를 다시 열면 볼 수 있다. `ureka.mock.scenario`에 `limit`(일일 한도 초과), `ai-timeout`(AI 시간 초과), `drop-after-delta`(답변 중 연결 끊김)를 넣고, `ureka.mock.chatDelayMs`에 `500`을 넣으면 답변이 천천히 표시된다. 끝나면 `localStorage.removeItem`으로 지운다.

새 화면은 `src/stories/Pages.stories.tsx`에 추가한다. 스토리가 깨지면 `npm test`가 실패한다.

배포용 정적 파일이 필요하면 아래를 실행한다. 결과는 `storybook-static` 폴더에 생긴다.

```bash
npm run build-storybook
```

## Vitest

브라우저 없이 코드와 화면 동작을 검사한다. 테스트는 `src/test`와 각 기능 폴더의 `*.test.ts(x)`에 있다.

```bash
npm test                                  # 전체 1회
npx vitest                           # 파일을 고칠 때마다 다시 실행
npx vitest run src/test/chat.test.tsx # 파일 하나만
npx vitest run -t "대화 삭제"          # 이름으로 골라서
```

## Playwright

실제 브라우저로 회원 흐름과 320px 화면을 검사한다. 개발 서버는 5199 포트로 자동으로 켜진다. 테스트는 `e2e`에 있다.

처음 한 번은 브라우저를 설치한다.

```bash
npx playwright install chromium
```

```bash
npm run e2e                                   # 전체 실행
npm run e2e -- --ui                              # 화면에서 골라 실행하고 과정 보기
npm run e2e -- --headed                          # 브라우저 창을 띄워 실행
npm run e2e -- -g "관리자 콘솔"                    # 이름으로 골라서
```

실패하면 `test-results`에 기록이 남는다. 터미널에 나온 경로로 아래처럼 연다.

```bash
npx playwright show-trace test-results/<폴더>/trace.zip
```

## 코드 검사와 정리

```bash
npm run typecheck      # 타입 검사
npm run lint           # 코드 규칙 검사
npm run format:check   # 형식 검사
npm run format         # 형식 자동 정리
```

`IncidentFormDialog.tsx`의 `react-hooks/incompatible-library` 경고 1건은 알려진 경고이고 오류가 아니다.

## 빌드

```bash
npm run build          # dist 폴더에 운영 빌드 생성
npm run check:bundle   # 운영 빌드에 시연 화면이 들어가지 않았는지 확인
npx vite preview
```

빌드에는 가짜 API가 들어가지 않는다. `vite preview`도 백엔드가 떠 있어야 데이터가 나온다. 시연 화면까지 보려면 `VITE_ENABLE_PREVIEW_FEATURES=true npm run build`로 빌드하고, 확인한 뒤 `npm run build`로 다시 빌드한다. 켠 값은 운영 배포에 쓰지 않는다.

## 커밋 전 검사

```bash
npm run format:check && npm run lint && npm run typecheck && npm test && npm run build && npm run check:bundle && npm run e2e
```

## 실제 백엔드와 연결

프론트는 `ureka_API명세서_v2`를 따른다. 백엔드가 떠 있지 않으면 로그인과 조회가 실패한다.

```bash
cd ~/Desktop/projects/kdt-ureka/ureka-local
./run.sh start

cd ~/Desktop/projects/kdt-ureka/ureka-frontend
npm run dev
```

| 서비스  | 포트 | 프론트 주소         |
| ------- | ---- | ------------------- |
| auth    | 8081 | `/api/auth/v1/*`    |
| chat    | 8082 | `/api/chat/v1/*`    |
| content | 8083 | `/api/content/v1/*` |
| 추천    | 8000 | (chat이 내부 호출)  |

인증 메일은 http://localhost:8025 에서 확인한다. 백엔드를 끌 때는 서비스 창을 `Ctrl+C`로 끄고 `ureka-local`에서 `./run.sh stop`을 실행한다.

관리자 서비스는 아직 없다. 프록시는 8084로 보내 두었으므로 `npm run dev`에서는 관리자 화면이 조회 실패로 보이고 공지 배너가 나오지 않는다. 사용자 기능은 정상이다.

## 환경 변수

`.env.example`을 복사해 `.env.local`을 만든다.

| 이름                           | 뜻                                                                |
| ------------------------------ | ----------------------------------------------------------------- |
| `VITE_API_BASE_URL`            | 백엔드 주소. 비우면 개발 서버는 프록시, 빌드는 같은 도메인 `/api` |
| `VITE_ENABLE_PREVIEW_FEATURES` | 운영 빌드에 시연 화면을 넣는다                                    |

## 문제 해결

| 증상                                   | 해결                                                           |
| -------------------------------------- | -------------------------------------------------------------- |
| 실행 오류가 나고 패키지를 찾지 못한다  | `npm ci --legacy-peer-deps` 다시 실행                          |
| 로그인과 조회가 전부 실패한다          | `ureka-local`에서 `./run.sh start`로 백엔드를 켠다             |
| `npm run dev`인데 가짜 데이터가 보인다 | 개발자 도구 Application → Service Workers에서 해제 후 새로고침 |
| `npm run e2e`가 포트 오류로 멈춘다     | 5199 포트를 쓰는 프로그램을 끈다                               |
| Playwright가 브라우저를 찾지 못한다    | `npx playwright install chromium` 실행                         |
