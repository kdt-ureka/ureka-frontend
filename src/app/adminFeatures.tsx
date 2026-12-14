import type { RouteObject } from 'react-router-dom';

/** 관리자 화면만 켠다. 운영 빌드는 VITE_ENABLE_ADMIN=true가 필요하며, API 권한은 서버가 검사한다. */
export const adminRoutes: RouteObject[] = __ADMIN_FEATURES__
  ? [
      { path: '/admin/login', lazy: async () => ({ Component: (await import('@/features/admin/AdminAuthPages')).AdminLoginPage }) },
      {
        path: '/admin',
        lazy: async () => ({ Component: (await import('@/features/admin/AdminLayout')).AdminLayout }),
        children: [
          { path: 'password', lazy: async () => ({ Component: (await import('@/features/admin/AdminAuthPages')).AdminPasswordPage }) },
          { path: 'accounts', lazy: async () => ({ Component: (await import('@/features/admin/AdminAccountsPage')).AdminAccountsPage }) },
          { path: 'members', lazy: async () => ({ Component: (await import('@/features/admin/AdminMembersPage')).AdminMembersPage }) },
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
