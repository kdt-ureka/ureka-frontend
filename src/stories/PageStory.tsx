import { clearActivity } from '@/app/activity';
import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { createQueryClient } from '@/app/api/queryClient';
import { sessionStore, signIn } from '@/app/api/session';
import { noticeStore } from '@/app/notice';
import { appRoutes } from '@/app/routes';
import { bootstrapStore, syncQueriesWithSession } from '@/app/sessionBootstrap';
import { resetSetup } from '@/features/persona/setupStore';
import { resetAdminMock } from '@/mocks/adminHandlers';
import { seedUser } from '@/mocks/data';
import { mockTokens } from '@/mocks/handlers';
import { mockState, resetMockState, saveMockState } from '@/mocks/state';

export interface PageStoryProps {
  /** 처음 열 주소 */
  path: string;
  /** 스토리에서 기대하는 화면 제목. 자동 검사가 쓴다 */
  heading: string;
  member?: boolean;
  /** 화면을 열기 전에 가짜 데이터를 채운다 */
  seed?: () => void;
}

/** 실제 라우터와 가드를 그대로 쓰고 데이터만 가짜 API로 받아 페이지 전체를 띄운다 */
function start({ path, member, seed }: PageStoryProps) {
  resetMockState();
  resetAdminMock();
  clearActivity();
  resetSetup();
  signIn('reset');
  noticeStore.setState({ message: null });
  mockState.currentUserId = member ? seedUser.userId : null;
  sessionStore.setState({ accessToken: member ? mockTokens.accessToken : null, guestToken: null });
  bootstrapStore.setState({ status: 'ready' });
  seed?.();
  saveMockState();
  const queryClient = createQueryClient();
  syncQueriesWithSession(queryClient);
  return { queryClient, router: createMemoryRouter(appRoutes, { initialEntries: [path] }) };
}

export function PageStory(props: PageStoryProps) {
  const [{ queryClient, router }] = useState(() => start(props));
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
