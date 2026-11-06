import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';

/**
 * 요구사항에서 이번 버전 제외(Won't)인 기능의 시연용 화면을 켠다. 숏츠, 평가, Top 10, 에디터 추천, 소셜 로그인 버튼과
 * 아직 데이터가 없는 활동 작품 목록, 알림 설정, 작품 회차와 유사 작품, 관리자 콘솔이 해당한다.
 * 개발 서버에서는 켜지고, 운영 빌드에서는 VITE_ENABLE_PREVIEW_FEATURES=true일 때만 켜진다.
 * 값이 고정 데이터라서 그대로 배포하면 동작하는 기능처럼 보인다.
 * 아래 분기는 __PREVIEW_FEATURES__를 직접 써야 한다. 그래야 꺼진 빌드에서 화면 코드와 데이터가 번들째 빠진다.
 */
export const PREVIEW_FEATURES = __PREVIEW_FEATURES__;

export const previewRoutes: RouteObject[] = __PREVIEW_FEATURES__
  ? [
      { path: '/shorts', lazy: async () => ({ Component: (await import('@/features/shorts/ShortsPage')).ShortsPage }) },
      { path: '/evaluation', lazy: async () => ({ Component: (await import('@/features/evaluation/EvaluationPage')).EvaluationPage }) },
    ]
  : [];

export const adminRoutes: RouteObject[] = __PREVIEW_FEATURES__
  ? [
      {
        path: '/admin',
        lazy: async () => ({ Component: (await import('@/features/admin/AdminLayout')).AdminLayout }),
        children: [
          { path: 'alerts', lazy: async () => ({ Component: (await import('@/features/admin/AlertsPage')).AlertsPage }) },
          { path: 'incidents', lazy: async () => ({ Component: (await import('@/features/admin/IncidentsPage')).IncidentsPage }) },
          {
            path: 'incidents/:incidentId',
            lazy: async () => ({ Component: (await import('@/features/admin/IncidentDetailPage')).IncidentDetailPage }),
          },
        ],
      },
    ]
  : [];

export const HomePreviewSections = __PREVIEW_FEATURES__
  ? lazy(async () => ({ default: (await import('@/features/home/HomePreviewSections')).HomePreviewSections }))
  : null;

export const MyPageDiscovered = __PREVIEW_FEATURES__
  ? lazy(async () => ({ default: (await import('@/features/mypage/MyPageDiscovered')).MyPageDiscovered }))
  : null;

export const ContentPreviewSections = __PREVIEW_FEATURES__
  ? lazy(async () => ({ default: (await import('@/features/content/ContentPreviewSections')).ContentPreviewSections }))
  : null;
