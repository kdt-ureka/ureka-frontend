# ureka-frontend

> 공통 기준 문서(요구사항·API 계약·ERD·아키텍처·개발 규칙)는 [kdt-ureka/ureka-docs](https://github.com/kdt-ureka/ureka-docs)에 있습니다. 이 저장소 문서와 다르면 ureka-docs가 기준입니다. Docker 등 공통 가이드는 [ureka-docs/guides](https://github.com/kdt-ureka/ureka-docs/tree/main/guides)를 봅니다.

Ureka 사용자 화면의 초기 실행 환경입니다.

React 18·TypeScript·Vite 8 기반의 온보딩, 대화 화면, 페르소나 설정 및 mock 응답을 포함합니다. 관리자 화면·실제 로그인·권한·업무 API 연결은 후속 구현입니다.

## 로컬 개발

평소 화면 개발은 Node.js 24와 npm으로 진행합니다. 개발 서버가 코드 변경을 반영하므로 화면을 수정하면서 결과를 바로 확인할 수 있습니다.

이 저장소 폴더 안에서 실행합니다.

```sh
cp .env.example .env
npm ci
npm run dev
```

이미 `.env`가 있으면 복사 명령은 생략합니다.

개발 주소: http://localhost:5173

- `/setup/ott`, `/chat`, `/chat/settings`를 확인합니다.
- `VITE_API_BASE_URL`이 비어 있으면 브라우저 내 mock을 사용하므로 별도 서버·DB가 필요하지 않습니다.
- 의존성은 `package-lock.json`을 기준으로 `npm ci`로 설치합니다.
- 개발 서버는 `Ctrl+C`로 종료합니다.

## 검증

변경 후 아래 검사를 실행하고 브라우저에서 화면 동작을 확인합니다.

```sh
npm run lint
npm run typecheck
npm run build
```

`npm run build`는 TypeScript 검사 후 `dist/`를 생성합니다. 실제 수행한 검사와 결과를 PR에 기록합니다.

## Docker로 빌드 결과 확인

배포 전 확인이나 Docker·Nginx 설정 변경 시 사용합니다. 빌드된 정적 파일을 Nginx가 제공하는 환경에서 화면과 경로 새로고침을 확인합니다.

Docker가 실행 중인 상태에서 실행합니다. Dockerfile 안에서 의존성 설치, lint·TypeScript 검사·프로덕션 빌드를 수행하므로 Docker 실행만 확인할 때는 로컬 Node.js·npm이 필요하지 않습니다.

```sh
docker build -t ureka-frontend:local .
docker run --rm -p 127.0.0.1:3000:8080 ureka-frontend:local
```

접속 주소: http://localhost:3000

- 컨테이너 내부 포트는 8080, 호스트 포트는 3000입니다.
- `/chat`·`/setup/ott`를 직접 열거나 새로고침해도 화면이 표시되는지 확인합니다.
- Nginx는 React Router 경로에 SPA fallback을 적용합니다.
- 실행 중인 터미널에서 `Ctrl+C`로 종료하면 컨테이너가 삭제됩니다.
- 코드 변경 후에는 이미지를 다시 빌드하고 컨테이너를 다시 실행합니다.

별도 터미널에서 상태 응답을 확인합니다.

```sh
curl -fsS http://localhost:3000/healthz
```

`/healthz`는 Nginx 응답 여부를 확인합니다. JavaScript 실행이나 백엔드 준비 상태를 보장하지 않으므로 화면 동작은 브라우저에서 별도 확인합니다.

## 환경변수와 서버 연동

- `.env`는 이 저장소 루트에 둡니다. 상위 디렉터리의 환경 파일을 공유하지 않습니다.
- `VITE_API_BASE_URL`이 비어 있으면 mock 응답을 사용합니다.
- 기존 서버 연동 코드는 `POST /internal/recommend`의 SSE 응답을 읽습니다. 개발 인계용 경로이며 공식 chat API 계약과 공개 진입 경로는 추후 확정합니다.
- 내부 추천 API를 외부 Ingress에 직접 연결하지 않습니다.
- `VITE_` 환경변수는 브라우저 번들에 포함되는 공개 값입니다. API 키·비밀번호를 넣지 않습니다.
- API 주소는 개발 서버 시작 시 또는 이미지 빌드 시 반영됩니다.
- 로컬 개발 중 값을 변경하면 개발 서버를 재시작합니다.
- Docker에서는 이미지를 다시 빌드합니다. `docker run -e`만으로 정적 번들의 API 주소가 바뀌지 않습니다.

공식 연동 대상이 확정되면 이미지 빌드에 공개 API 주소를 전달할 수 있습니다.

```sh
docker build \
  --build-arg VITE_API_BASE_URL=https://api.example.com \
  -t ureka-frontend:local .
```

위 주소는 형식 설명용 예시입니다. 현재는 API 주소가 비어 있는 mock 모드로 확인합니다. 실제 서버 연동 시 CORS·인증·오류 처리와 SSE 계약을 별도 검증합니다.

## 이관 기준

원본: https://github.com/rayquaza410/todayone-ai

기준 revision: `5f75d3eb4ee765e6dd7ddb61a477499ff727a6a3`의 `frontend/`

원본과 자동 동기화되는 구조는 아닙니다. 화면 설명은 `docs/화면-담당.md`를 참고합니다.

- 기존 화면·라우팅·스타일·mock을 이관했습니다.
- 서비스명·브랜드·독립 저장소 환경변수 경로·Docker·실행 문서를 정리했습니다.
- 의존성 변경 시 `package.json`과 `package-lock.json`을 함께 반영합니다.
- 데이터·추천 서버·원본 저장소의 CI·Compose는 포함하지 않습니다.
- React·Vite의 정적 빌드를 제공하며 서버 측 렌더링은 포함하지 않습니다.

## 협업 및 배포 원칙

- 작업 브랜치 → PR → main을 사용하며 develop 브랜치는 두지 않습니다.
- dev/prod는 GitOps 환경별 설정으로 구분합니다.
- main 병합은 prod 배포를 뜻하지 않습니다.
- 실제 Kubernetes 배포는 아직 구성하지 않았습니다.
