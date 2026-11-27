import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';

/**
 * 요구사항에서 이번 버전 제외(Won't)인 기능의 시연용 화면을 켠다. 소셜 로그인 버튼, 알림 설정, 작품 회차가 해당한다.
 * 평가·마이페이지 활동 목록은 이 브라우저의 기록으로 운영 빌드에도 보인다(@/app/activity).
 * 개발 서버에서는 켜지고, 운영 빌드에서는 VITE_ENABLE_PREVIEW_FEATURES=true일 때만 켜진다.
 * 값이 고정 데이터라서 그대로 배포하면 동작하는 기능처럼 보인다.
 * 아래 분기는 __PREVIEW_FEATURES__를 직접 써야 한다. 그래야 꺼진 빌드에서 화면 코드와 데이터가 번들째 빠진다.
 */
export const PREVIEW_FEATURES = __PREVIEW_FEATURES__;

export const previewRoutes: RouteObject[] = [];

export const ContentPreviewSections = __PREVIEW_FEATURES__
  ? lazy(async () => ({ default: (await import('@/features/content/ContentPreviewSections')).ContentPreviewSections }))
  : null;
