# ureka frontend 인계 메모

## 압축 시점과 작업 상태

- 압축 시점: 2026-11-04 18:08:56 KST (2026-11-04T09:08:56Z)
- 브랜치: `codex/migrate-local-frontend`
- HEAD: `91b0a7559496641e5158abe796efd14fa4dfe6b8`
- 미커밋 변경 포함 여부: 포함
- 커밋·푸시·PR·main 머지: 하지 않음
- 원본 `/Users/mac/ureka-frontend`: 변경하지 않음

## 구현된 화면과 기능

- 홈: Figma 히어로 인물 모자이크, 에디터의 모먼트 선택 상태, OTT별 Top 10 가로 캐러셀, 좌우 화살표, 연결된 작품 상세 이동
- 로그인·가입: 소셜 로그인 준비 중 안내, 이메일 가입·인증 mock 흐름, 공통 `ureka` 로고
- AI 페르소나: 게스트 시스템 페르소나 채팅, 회원 커스텀 페르소나 생성·관리
- 채팅: 프리셋, 스트리밍·실패·재시도 상태, 추천 결과와 상세 이동
- 검색·상세·마이페이지
- 숏츠·평가 화면
- Dark/Light 테마 전환
- 오래된 비회원 토큰이 `AUTH_UNAUTHORIZED` 또는 `AUTH_TOKEN_EXPIRED`를 받으면 토큰을 폐기하고 guest token을 한 번 재발급하는 흐름

> 2026-11-04 정리: 숏츠, 평가, Top 10, 에디터 추천, 소셜 로그인 버튼, 활동 작품 목록, 작품 회차와 유사 작품은 시연 화면입니다. 개발 서버에서만 보이고 기본 운영 빌드에서는 빠집니다. 운영 빌드에 넣으려면 `VITE_ENABLE_PREVIEW_FEATURES=true`로 빌드합니다. 실제 백엔드 연동은 README의 `실제 백엔드 연동`을 봅니다.

## 이번 인계 점검 항목

1. 라이트 모드 홈 히어로의 이미지 경계가 밝은 배경으로 이어지는 토큰과 브라우저 표현을 확인했습니다. 다크 모드는 유지됩니다.
2. Top 10은 세로 나열이 아니라 OTT 탭과 좌우 화살표를 사용하는 가로 캐러셀입니다. 첫 페이지 이전 화살표 비활성, 다음 페이지 이동, OTT 변경 시 선택 상태·목록 초기화를 확인했습니다.
3. 게스트 `렉캉이와 대화하기`는 `/chat/system-rekkang`, 회원 `페르소나 관리`는 `/persona/manage`로 이동하며 두 화면 모두 오류 문구 없이 표시됨을 확인했습니다.

## 실행 방법

```bash
cd ureka-frontend
npm ci --legacy-peer-deps
npm run dev
```

팀원은 `npm run dev` 실행 후 터미널에 표시되는 `Local:` 주소로 접속하면 됩니다. 개발 서버가 선택한 포트가 실행 환경마다 다를 수 있으므로 주소를 임의로 고정하지 않습니다.

`http://127.0.0.1:5180`은 이번 작업을 제 Mac에서 브라우저로 확인할 때 사용한 포트입니다. 팀원의 실행 주소를 의미하지 않습니다. 같은 포트로 확인하려면:

```bash
npm run dev -- --port 5180
```

## MSW 테스트 조건

- 아이디: `ureka`
- 비밀번호: `ureka12345`
- 이메일 인증 코드: `123456`
- MSW는 Storybook, Vitest, Playwright `npm run e2e`에서만 쓰고 개발 서버(`npm run dev`)는 실제 백엔드에 붙습니다.
- 실제 백엔드 연동은 인계 범위에서 확인하지 않았습니다. API 계약은 변경하지 않았습니다.

## 검사 결과

- `npm run format:check`: 통과
- `npm run lint`: 통과
- `npm run typecheck`: 통과
- `npm test`: 17개 파일, 444개 통과
- `npm run build`: 통과
- `npm run build-storybook`: 통과
- `npm run e2e`: 13개 통과
- `git diff --check`: 통과

E2E 병렬 실행에서 스트리밍 이탈 테스트가 한 차례 타이밍 실패했지만, 해당 테스트 단독 재실행과 전체 재실행에서는 모두 통과했습니다.

## 남은 오류·디자인 차이·미확정 사항

- Top 10 Figma에는 10개 랭크 카드가 있으며 현재 mock이 제공하는 연결·확인 가능한 작품만 상세 링크를 가집니다. 연결 데이터가 없는 Figma 작품은 임의 상세로 연결하지 않았습니다.
- Figma에서 확인되지 않은 Top 10 후순위 작품의 실제 제목·상세 API 연결은 미확정입니다.
- Figma의 일부 이미지·문구는 디자인 자산이며 실제 백엔드 데이터가 아닙니다.
- 빌드에서 큰 청크 경고가 있지만 실패는 아닙니다.
- 관리자 콘솔은 미구현입니다. 관리자 콘솔 Figma 페이지도 이번 작업본에 적용하지 않았으며, 이번 인계본의 작업 범위에서 제외했습니다.

## Figma 기준

- 최종 디자인: https://www.figma.com/design/GF2zGgUzG8S3cJEbSbr5By/3%ED%8C%80_%EC%9E%91%EC%8B%AC%EC%9D%80-%EB%94%B1-%EC%84%B8-%EB%8B%AC-%EB%A7%8C%EC%9D%B4%EC%95%BC?node-id=1374-18734
- 디자인 시스템: https://www.figma.com/design/GF2zGgUzG8S3cJEbSbr5By/3%ED%8C%80_%EC%9E%91%EC%8B%AC%EC%9D%80-%EB%94%B1-%EC%84%B8-%EB%8B%AC-%EB%A7%8C%EC%9D%B4%EC%95%BC?node-id=697-74
- 이번 비교 프레임: 홈 `1395:29768`, Top 10 섹션 `1395:29800`, Top 10 캐러셀 `1395:29818`, 다음 화살표 `1395:29900`, 배너 상태 `1395:29901`
