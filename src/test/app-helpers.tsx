import { onTestFinished } from 'vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setupServer } from 'msw/node';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { createQueryClient } from '@/app/api/queryClient';
import { sessionStore, signIn } from '@/app/api/session';
import { noticeStore } from '@/app/notice';
import { appRoutes } from '@/app/routes';
import { bootstrapStore, startSessionRestore, syncQueriesWithSession } from '@/app/sessionBootstrap';
import { resetSetup } from '@/features/persona/setupStore';
import { adminHandlers } from '@/mocks/adminHandlers';
import { appHandlers } from '@/mocks/appHandlers';
import { mockState, resetMockState } from '@/mocks/state';

export const server = setupServer(...adminHandlers, ...appHandlers);

// 각 테스트가 시작한 복원 요청이 끝나야 mock 상태와 핸들러를 안전하게 초기화할 수 있다.
const pendingRestores: Promise<void>[] = [];

export function setupAppServer() {
  beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
  afterEach(async () => {
    await Promise.all(pendingRestores);
    pendingRestores.length = 0;
    server.resetHandlers();
  });
  afterAll(() => server.close());
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    resetMockState();
    signIn('reset');
    sessionStore.setState({ accessToken: null, guestToken: null });
    bootstrapStore.setState({ status: 'ready' });
    noticeStore.setState({ message: null });
    resetSetup();
  });
}

/** refresh 쿠키가 있는 브라우저를 흉내 낸다 */
export function asMember() {
  mockState.currentUserId = 'mock-user';
}

export function renderApp(path: string) {
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { ...queryClient.getDefaultOptions().queries, retryDelay: 0 } });
  const stop = syncQueriesWithSession(queryClient);
  onTestFinished(stop);
  pendingRestores.push(startSessionRestore());
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  const view = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { ...view, router, queryClient, user: userEvent.setup() };
}
