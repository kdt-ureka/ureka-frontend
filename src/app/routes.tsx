import { Navigate, type RouteObject } from 'react-router-dom';
import { AccountRecoveryPage } from '@/features/auth/AccountRecoveryPage';
import { RecoverySession } from '@/features/auth/RecoverySession';
import { LoginPage } from '@/features/auth/LoginPage';
import { SignupPage } from '@/features/auth/SignupPage';
import { SocialCallbackPage } from '@/features/auth/SocialCallbackPage';
import { ChatPage, MultiChatPage } from '@/features/chat/ChatPage';
import { ContentDetailPage } from '@/features/content/ContentDetailPage';
import { HomePage } from '@/features/home/HomePage';
import { PrivacyPolicyPage, TermsPage } from '@/features/legal/LegalDocumentPage';
import { MyPage } from '@/features/mypage/MyPage';
import { GenreRecommendPage } from '@/features/persona/GenreRecommendPage';
import { PersonaEntryPage } from '@/features/persona/PersonaEntryPage';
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
      // 소셜 로그인에서 돌아오는 곳. 로그인 여부를 이 화면이 직접 판단해서 GuestOnly 밖에 둔다
      { path: '/sso/callback', element: <SocialCallbackPage /> },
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
          // 선택 화면 없이 회원 여부·커스텀 유무로 바로 보낸다(#54)
          { path: '/persona', element: <PersonaEntryPage /> },
          // 장르 추천(PERSONA-003)은 뺄지 옮길지 미결정이라 진입만 숨기고 주소는 남긴다(#54)
          { path: '/persona/:personaId/recommend', element: <GenreRecommendPage /> },
          { path: '/chat/conversations/:conversationId?', element: <MultiChatPage /> },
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
          { path: '/mypage', element: <MyPage /> },
          {
            path: '/evaluation',
            lazy: async () => ({ Component: (await import('@/features/evaluation/EvaluationPage')).EvaluationPage }),
          },
          ...previewRoutes,
        ],
      },
      { path: '/shorts', element: <Navigate replace to="/discover" /> },
      { path: '/discover', lazy: async () => ({ Component: (await import('@/features/discover/DiscoveryPage')).DiscoveryPage }) },
      {
        path: '/discover/articles',
        lazy: async () => ({ Component: (await import('@/features/discover/DiscoveryArticlesPage')).DiscoveryArticlesPage }),
      },
      {
        path: '/discover/articles/:slug',
        lazy: async () => ({ Component: (await import('@/features/discover/EditorialArticlePage')).EditorialArticlePage }),
      },
      { path: '/search', element: <SearchPage /> },
      { path: '/search/results', element: <SearchResultsPage /> },
      { path: '/contents/:contentId', element: <ContentDetailPage /> },
      { path: '/people/:personId', element: <PersonContentsPage /> },
      // 구글 로그인 앱 정보 등 바깥에서 거는 주소. 로그인 없이 본다(푸터 팝업과 같은 본문)
      { path: '/privacy', element: <PrivacyPolicyPage /> },
      { path: '/terms', element: <TermsPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
];
