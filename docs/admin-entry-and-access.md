# 관리자 화면 진입과 외부 접근 제한 경로

2026-11-16 기준. [frontend #57](https://github.com/kdt-ureka/ureka-frontend/issues/57)의 CN 전달 자료입니다.
프런트 버튼과 경로 목록을 정리하며, **EKS의 IP 제한을 적용한 결과는 아닙니다.**

## 관리자 화면으로 들어가기

1. 관리자 역할이 있는 계정으로 로그인합니다.
2. 마이페이지의 **계정 설정** 목록에서 **관리자**를 누릅니다.
3. `/admin/incidents` 장애 목록에서 장애 등록·공지를 관리합니다.

- 로그인 access 토큰의 `typ=access`, 유효한 `exp`, 문자열 배열 `roles`의 `ADMIN`으로 버튼 표시를 판단합니다. 비회원·일반 회원·읽을 수 없는 토큰에는 표시하지 않습니다.
- 새 토큰으로 역할이 갱신되면 표시도 갱신되고, 로그아웃하면 숨깁니다. 역할 부여·회수는 이미 발급된 토큰에 즉시 반영되지 않습니다. 공통 JWT 계약대로 다음 토큰 발급부터 반영됩니다(최대 15분).
- 운영 이미지에 `VITE_ENABLE_ADMIN=true`가 있어야 관리자 라우트와 버튼이 켜집니다. 기본 빌드에서는 둘 다 꺼지며, 개발 서버는 기존 설정대로 켜집니다. 시연 기능 플래그와는 별개입니다.
- 버튼은 일반 `<a href="/admin/incidents">`입니다. 클릭하면 문서를 새로 요청하여 로드밸런서의 관리자 경로 IP 검사도 거치도록 합니다.
- 이 판단은 화면 표시용입니다. 브라우저는 JWT 서명을 검증하지 않으며, 버튼을 숨기는 것으로 API 접근을 막지 않습니다. 실제 API 권한 검사는 **ops 서버가 계속 수행**합니다.
- 관리자 계정 발급·역할 부여 방식은 auth 담당과 별도 협의합니다. 이 작업에서 계정을 만들거나 DB 역할을 바꾸지 않습니다.

## CN이 제한할 경로와 공개 예외

관리자 화면과 API는 팀·강사 허용 IP에서만 접근하게 합니다. 실제 IP/CIDR·ALB/Ingress/WAF 설정·배포는 CN 담당입니다.
`*`는 이 문서의 하위 경로 범위를 뜻합니다. 실제 장비의 경로 패턴 문법과 맞춰 적용해야 합니다.

| 구분                  | 요청 경로                             | 외부 접근 방침                                                                                       |
| --------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 관리자 화면 시작 주소 | `/admin`                              | 허용 IP만. `/admin/*`만 지정해서 이 주소가 빠지지 않게 확인                                          |
| 관리자 화면 전체      | `/admin/*`                            | 허용 IP만. `/admin/` 포함                                                                            |
| 관리자 API 기본 경로  | `/api/admin`, `/api/admin/*`          | 아래 공개 GET 1개를 제외하고 모든 메서드는 허용 IP만. 현재 `/api/admin/v1/*` 및 향후 관리자 API 포함 |
| **공개 공지 예외**    | **GET `/api/admin/v1/public-notice`** | **모든 사용자 IP에 허용. 로그인 토큰 불필요**                                                        |

공개 예외는 관리자 API 전체 제한보다 먼저 판정하도록 합니다. **경로 전체나 모든 메서드를 공개하지 않습니다.**
같은 경로의 POST/PATCH/DELETE/HEAD 등은 공개 예외가 아닙니다. 현재 ops도 정확한 경로의 GET만 권한 검사에서 제외합니다.
쿼리 문자열은 경로와 별개이므로 `?…`가 붙은 정상 GET도 동일한 공개 조회로 처리합니다.
뒤에 `/`나 추가 경로가 붙은 요청을 공개 예외로 넓히지 않습니다.

제안하는 판정 순서는 다음과 같습니다(배포 설정 자체는 아님).

1. 정확한 공개 공지 경로 + GET → 기존 ops 대상에 전달
2. 관리자 화면/API 경로 + 팀·강사 허용 IP → 기존 해당 대상으로 전달
3. 관리자 화면/API 경로 + 그 외 IP → 거부
4. 나머지 사용자 경로 → 기존 라우팅 유지

허용 IP 안에서도 관리자 API의 인증은 생략하지 않습니다. 토큰 없음은 401, 유효한 일반 회원·guest 토큰은 403, ADMIN은 기존 API 규칙을 따릅니다.
허용 IP 밖에서는 ADMIN 토큰이 있어도 네트워크 단계에서 거부되어야 합니다.

### 화면 경로 상세

| 화면           | 경로                           | 현재 구현                                                                    |
| -------------- | ------------------------------ | ---------------------------------------------------------------------------- |
| 관리자 시작    | `/admin`, `/admin/`            | `/admin/alerts`로 이동하는 기존 동작 유지. 새 버튼은 장애 목록으로 직접 연결 |
| 알림 목록      | `/admin/alerts`                | 프런트 화면 있음. 실제 알림 API는 아직 미구현                                |
| 장애 목록·등록 | `/admin/incidents`             | 실제 ops API 연결됨. 새 관리자 버튼의 목적지                                 |
| 장애 상세·수정 | `/admin/incidents/:incidentId` | 실제 ops API 연결됨                                                          |

### API 경로 상세

| API             | 메서드·경로                                                  | ops main 구현                     |
| --------------- | ------------------------------------------------------------ | --------------------------------- |
| API-OPS-001·002 | GET `/api/admin/v1/alerts`, `/api/admin/v1/alerts/{alertId}` | 미구현. 관리자 제한 범위에는 포함 |
| API-OPS-003     | PATCH `/api/admin/v1/alerts/{alertId}/review`                | 미구현. 관리자 제한 범위에는 포함 |
| API-OPS-004     | PUT `/api/admin/v1/alerts/{alertId}/incident`                | 미구현. 관리자 제한 범위에는 포함 |
| API-OPS-006·007 | GET·POST `/api/admin/v1/incidents`                           | 구현됨                            |
| API-OPS-008·009 | GET·PATCH `/api/admin/v1/incidents/{incidentId}`             | 구현됨                            |
| API-OPS-010     | PATCH `/api/admin/v1/incidents/{incidentId}/status`          | 미구현. 관리자 제한 범위에는 포함 |
| API-OPS-011     | POST `/api/admin/v1/incidents/{incidentId}/recovery`         | 미구현. 관리자 제한 범위에는 포함 |
| API-OPS-012     | POST `/api/admin/v1/incidents/{incidentId}/notes`            | 미구현. 관리자 제한 범위에는 포함 |
| API-OPS-013     | **GET `/api/admin/v1/public-notice`**                        | **구현됨. 일반 사용자 공개 예외** |

아직 미구현인 API의 404를 이번 작업에서 구현 완료로 바꾸지 않습니다.

## 관리자 IP 제한에 함께 묶지 않을 경로

- `/`, `/login`, `/signup`, `/find-id`, `/reset-password`, `/mypage` 등 사용자 화면
- `/api/auth/*`, `/api/chat/*`, `/api/content/*`: 기존 각 서비스의 로그인·권한 규칙 유지. 관리자만 쓰는 로그인 API는 따로 없습니다.
- `/assets/*`, 글꼴·공통 이미지 등 사용자 화면과 공유하는 정적 파일
- `/healthz`: 현재 frontend nginx의 상태 확인 주소. 로드밸런서 상태 검사가 계속 통과하도록 CN이 점검

`/internal/*`와 Actuator·관측용 포트는 일반 사용자 공개 예외가 아닙니다.
API-OPS-005 `POST /internal/v1/alerts`는 Alertmanager 내부 호출용 명세이며 현재 ops main에는 구현돼 있지 않습니다.
`/internal/bootstrap`도 내부 확인용입니다. 이 경로들은 외부 대상 그룹으로 공개하지 않고, 관리자의 IP 허용만으로 외부에 열지도 않습니다.
백엔드 `/healthz`·`/readyz` 등은 내부 상태 검사와 외부 라우팅을 구분합니다.

## SPA와 프록시에서 확인할 사항

- 현재 프런트는 공유 SPA이며 `/assets/*`의 관리자 자바스크립트 파일을 IP 제한으로 감추는 구조가 아닙니다. 다른 클라이언트 이동이나 직접 실행까지 포함해 화면 코드의 비공개를 보장하는 것은 이 경로 제한의 범위가 아닙니다. 관리자 **데이터·작업은 API의 IP 제한과 서버 권한 검사로 보호**합니다. 화면 자체를 별도 경계로 격리해야 한다면 관리자 호스트/앱 분리를 CN과 추가 검토합니다.
- frontend nginx는 `/api/admin/` 요청을 ops로 그대로 프록시합니다. 외부에서 frontend를 거치는 경로와 ops로 직접 연결되는 경로 모두 같은 제한이 적용되어야 합니다. 다른 호스트·포트·Ingress로 돌아가는 경로가 없어야 합니다.
- 허용 IP는 실제 사용자 IP를 기준으로 판정합니다. 클라이언트가 임의로 보낸 `X-Forwarded-For`를 그대로 신뢰하거나, 모든 사용자가 공유하는 프록시 IP를 허용 목록에 넣지 않습니다. 앞단 프록시가 있다면 CN이 IP 판정 위치를 확인합니다.
- 공개 공지는 nginx 프록시 경로를 그대로 사용해야 합니다. 예외를 frontend의 `index.html` 응답으로 보내지 말고, API JSON 200과 본문을 확인합니다.

## 적용 후 확인표 — CN과 함께 수행

| 조건                       | 확인할 결과                                                                            |
| -------------------------- | -------------------------------------------------------------------------------------- |
| 일반 사용자 IP·로그인 없음 | 홈이 열리고 공개 공지 GET은 JSON 200. 공지 유무에 따라 배너 표시 또는 `notice: null`   |
| 허용 IP·ADMIN 로그인       | 마이페이지의 관리자 링크 → 장애 목록 → 공지 켜기/끄기 가능                             |
| 허용 IP·일반 회원          | 관리자 링크 없음. 관리자 API 직접 호출은 403                                           |
| 허용 IP·토큰 없음          | 관리자 API 직접 호출은 401                                                             |
| 비허용 IP·ADMIN 토큰 있음  | `/admin`, `/admin/`, 장애 목록·상세 및 관리자 API 요청이 앞단에서 거부됨               |
| 비허용 IP·공개 공지 주소   | GET만 허용. POST·PATCH·HEAD와 추가 경로·끝 슬래시는 공개 예외로 통과시키지 않음        |
| 일반 사용자 IP             | 로그인·회원가입·아이디 찾기·비밀번호 재설정·정적 파일·로드밸런서 상태 검사에 영향 없음 |

실제 kind/EKS·허용/비허용 IP에서의 위 확인은 이 PR의 로컬 UI 테스트와 별개입니다. CN이 정책을 적용한 뒤 결과를 이슈에 남깁니다.

## 기준과 구현 위치

- [공통 JWT·actor 계약 — roles·관리자 권한](https://github.com/kdt-ureka/ureka-docs/blob/main/api/JWT_actor_계약_v1.0.md)
- [공통 API 명세 — API-OPS-001~013](https://github.com/kdt-ureka/ureka-docs/blob/main/api/ureka_API명세서_v1.0.md)
- frontend: `src/app/adminFeatures.tsx`, `src/features/admin/contract.ts`, `nginx/default.conf.template`
- ops: `AdminAccess.kt`의 `/api/admin/**` 검사와 정확한 공개 GET 예외, `IncidentsController.kt`, `IncidentWrites.kt`, `PublicNoticeController.kt` (main `895b3c0`)
- [ALB 규칙 조건](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/rule-condition-types.html), [규칙 우선순위](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/listener-rules.html)

이 문서는 현재 서비스 구현과 CN 적용 범위를 정리합니다. 공통 API·JWT 계약의 필드·권한을 변경하지 않습니다.
