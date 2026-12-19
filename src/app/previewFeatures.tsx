import type { RouteObject } from 'react-router-dom';

/**
 * 요구사항에서 이번 버전 제외(Won't)인 기능의 시연용 화면을 켠다. 알림 설정이 해당한다.
 * 소셜 로그인 버튼은 VITE_SOCIAL_PROVIDERS로 따로 켠다(src/features/auth/social.ts).
 * 마이페이지의 찜·평가 완료 목록과 취향 분석도 고정 시연 데이터라 여기에 묶는다(사용성 테스트 전 결정, 12/15).
 * 개발 서버에서는 켜지고, 운영 빌드에서는 VITE_ENABLE_PREVIEW_FEATURES=true일 때만 켜진다.
 * 값이 고정 데이터라서 그대로 배포하면 동작하는 기능처럼 보인다.
 * 아래 분기는 __PREVIEW_FEATURES__를 직접 써야 한다. 그래야 꺼진 빌드에서 화면 코드와 데이터가 번들째 빠진다.
 */
export const PREVIEW_FEATURES = __PREVIEW_FEATURES__;

export const previewRoutes: RouteObject[] = [];
