import type { RouteObject } from 'react-router-dom';
import { AccountRecoveryPage } from '@/features/auth/AccountRecoveryPage';
import { RecoverySession } from '@/features/auth/RecoverySession';
import { LoginPage } from '@/features/auth/LoginPage';
import { SignupPage } from '@/features/auth/SignupPage';
import { ChatPage } from '@/features/chat/ChatPage';
import { ContentDetailPage } from '@/features/content/ContentDetailPage';
import { HomePage } from '@/features/home/HomePage';
import { MyPage } from '@/features/mypage/MyPage';
import { GenreRecommendPage } from '@/features/persona/GenreRecommendPage';
import { PersonaManagePage } from '@/features/persona/PersonaManagePage';
import { PersonaSelectPage } from '@/features/persona/PersonaSelectPage';
import { SetupDonePage } from '@/features/persona/SetupDonePage';
import { SetupEraPage } from '@/features/persona/SetupEraPage';
import { SetupGenresPage } from '@/features/persona/SetupGenresPage';
import { SetupOttPage } from '@/features/persona/SetupOttPage';
import { PersonContentsPage } from '@/features/search/PersonContentsPage';
import { SearchPage } from '@/features/search/SearchPage';
import { SearchResultsPage } from '@/features/search/SearchResultsPage';
import { AppShell, NotFound, RouteError } from './AppShell';
import { GuestOnly, RequireMember, SessionBoundary } from './guards';
import { adminRoutes } from './adminFeatures';
import { previewRoutes } from './previewFeatures';

export const appRoutes: RouteObject[] = [
  ...adminRoutes,
  {
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <HomePage /> },
      {
        element: <GuestOnly />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/signup', element: <SignupPage /> },
          {
            element: <RecoverySession />,
            children: [
              { path: '/find-id', element: <AccountRecoveryPage key="find-id" mode="username" /> },
              { path: '/reset-password', element: <AccountRecoveryPage key="reset-password" mode="password" /> },
            ],
          },
        ],
      },
      {
        element: <SessionBoundary />,
        children: [
          { path: '/persona', element: <PersonaSelectPage /> },
          { path: '/persona/:personaId/recommend', element: <GenreRecommendPage /> },
          { path: '/chat/:personaId', element: <ChatPage /> },
        ],
      },
      {
        element: <RequireMember />,
        children: [
          { path: '/persona/setup/ott', element: <SetupOttPage /> },
          { path: '/persona/setup/genres', element: <SetupGenresPage /> },
          { path: '/persona/setup/era', element: <SetupEraPage /> },
          { path: '/persona/setup/done', element: <SetupDonePage /> },
          { path: '/persona/manage', element: <PersonaManagePage /> },
          { path: '/mypage', element: <MyPage /> },
          ...previewRoutes,
        ],
      },
      { path: '/search', element: <SearchPage /> },
      { path: '/search/results', element: <SearchResultsPage /> },
      { path: '/contents/:contentId', element: <ContentDetailPage /> },
      { path: '/people/:personId', element: <PersonContentsPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
];
