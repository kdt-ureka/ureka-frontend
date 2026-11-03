# ureka-frontend

Ureka 사용자 화면의 초기 실행 환경입니다. React 18·TypeScript·Vite 5 기반의 온보딩, 대화 화면, 페르소나 설정 및 mock 응답을 포함합니다. 관리자 화면·실제 로그인·권한·업무 API 연결은 아직 구현하지 않았습니다.

## 로컬 실행

Node.js 24와 npm을 사용합니다. 의존성 버전은 package-lock.json을 기준으로 설치합니다.

```sh
cp .env.example .env
npm ci
npm run dev
```

개발 주소: http://localhost:5173 · `/setup/ott`, `/chat`, `/chat/settings`를 확인합니다. API 주소가 비어 있으면 브라우저 내 mock을 사용하므로 별도 서버·DB가 필요하지 않습니다.

## 검증

```sh
npm run lint
npm run typecheck
npm run build
```

`npm run build`는 TypeScript 검사 후 `dist/`를 생성합니다. 위 명령은 검증 절차이며 실제 통과 여부는 PR에 기록합니다.

## Docker 실행

```sh
docker build -t ureka-frontend:local .
docker run --rm --name ureka-frontend-check -p 127.0.0.1:3000:8080 ureka-frontend:local
```

컨테이너 포트는 8080, 로컬 접속 포트는 3000입니다. http://localhost:3000 에서 화면을 확인하고 `/chat`·`/setup/ott` 주소를 직접 열거나 새로고침해도 페이지가 표시되는지 확인합니다. Nginx는 React Router 경로에 SPA fallback을 적용합니다.

```sh
curl -fsS http://localhost:3000/healthz
```

`/healthz`는 Nginx 응답 여부를 확인하며 JavaScript 실행이나 백엔드 준비 상태를 보장하지 않습니다. 화면 동작은 브라우저에서 별도 검증합니다.

## 환경 변수와 서버 연동

- `.env`는 이 저장소 루트에 둡니다. 상위 디렉터리의 환경 파일을 공유하지 않습니다.
- `VITE_API_BASE_URL`이 비어 있으면 mock 응답을 사용합니다. 브라우저에서 선택한 시나리오로 여러 추천 결과·오류 화면을 확인할 수 있습니다.
- 기존 서버 연동 코드는 `POST /internal/recommend`의 SSE 응답을 읽습니다. 개발 인계용 경로이며 공식 chat API 계약과 공개 진입 경로는 추후 확정합니다. 초기 설정에서 내부 추천 API를 외부 Ingress에 연결하지 않습니다.
- Vite의 `VITE_` 환경 변수는 클라이언트 번들에 포함되는 공개 값입니다. API 키·비밀번호를 넣지 않습니다.
- API 주소는 개발 서버 시작 시 또는 이미지 빌드 시 반영됩니다. 변경 후 개발 서버를 재시작하거나 이미지를 다시 빌드합니다. 실행 시 `docker run -e`만으로 정적 번들의 API 주소가 바뀌지 않습니다.

공식 연동 대상이 확정된 뒤 이미지 빌드에 공개 API 주소를 전달할 수 있습니다.

```sh
docker build --build-arg VITE_API_BASE_URL=https://api.example.com -t ureka-frontend:local .
```

위 주소는 형식 설명용 예시입니다. 현재 검증은 빈 값의 mock 모드로 진행합니다. 실제 서버 연동 시 CORS·인증·오류 처리와 SSE 계약을 별도 확인해야 합니다.

## 이관 기준

원본: https://github.com/rayquaza410/todayone-ai · revision `5f75d3eb4ee765e6dd7ddb61a477499ff727a6a3`의 `frontend/`. 화면 설명은 `docs/화면-담당.md`를 참고합니다. 이관 기준을 기록한 것이며 해당 원본에 자동 동기화되는 구조는 아닙니다.

- 기존 화면·라우팅·스타일·mock과 잠금 파일의 의존성을 유지합니다.
- 서비스명, 브랜드, 독립 저장소 환경 변수 경로, Docker 및 실행 문서를 정리합니다.
- 데이터·추천 서버·원본 저장소의 CI·Compose는 복사하지 않습니다.
- Next.js 구성은 사용하지 않습니다. React·Vite의 정적 빌드를 제공하며 서버 측 렌더링은 포함하지 않습니다.
- 브랜치 → PR → main을 사용하며 develop 브랜치는 두지 않습니다.
- dev/prod는 GitOps 환경별 설정으로 구분하고 main 병합은 prod 배포를 뜻하지 않습니다. 실제 Kubernetes 배포는 아직 구성하지 않았습니다.
