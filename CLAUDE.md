@AGENTS.md

# 작업 기준

## 판단 우선순위 (위가 우선)

1. 규의 최신 지시
2. 요구사항·API·ERD·Validation **v1.0**
3. 이 레포의 코드 구조, 빌드 설정, 린터
4. 공통 컨벤션과 Python 컨벤션 (참고용)
5. 슈퍼파워 스킬은 계획·테스트·검증 절차로만 사용

## 규칙

- 컨벤션이 위 기준과 다르면 상위 기준을 따르고, 차이는 보고만 한다.
- 컨벤션의 "기존 코드 전체 정돈"은 하지 않는다. 이번 변경과 관련된 코드만 고친다.
- 입력 오류는 API 명세서와 Validation 기준 문서의 400을 따른다.
- 레포 구조와 의존성 도구는 현재 레포 기준을 따른다.
- 코드 규칙은 가능하면 린터와 CI로 강제한다. 문서로만 남은 규칙을 완료 조건으로 삼지 않는다.
- 스킬 절차가 문서 기준이나 규의 지시와 다르면 임의로 판단하지 말고 멈춰서 묻는다.
- 미결정 사항은 임의로 구현하지 않는다. 계획에 영향만 적는다.
- push, PR, main 브랜치 커밋은 요청 전까지 하지 않는다.

## 이 레포

React 18 / TypeScript 5.6 / Vite 8 / React Router 7 / **pnpm**(npm 아님).
검사: `pnpm lint`, `pnpm typecheck`, `pnpm test`(Vitest), `pnpm e2e`(Playwright), `pnpm format:check`.
가짜 데이터(MSW)는 Storybook·Vitest·`pnpm e2e`에서만 쓴다. `pnpm dev`는 실제 백엔드에 붙는다.
