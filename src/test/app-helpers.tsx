import { expect, onTestFinished, vi } from 'vitest';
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

export function setupAppServer() {
  beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
  afterEach(async () => {
    // 복원은 모듈 전역이다. 끝나기 전에 다음 테스트로 넘어가면 앞 테스트의 복원 결과를 물려받는다
    await vi.waitFor(() => expect(bootstrapStore.getState().status).not.toBe('restoring'));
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

export function renderApp(path: string, { skipSessionRestore = false }: { skipSessionRestore?: boolean } = {}) {
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { ...queryClient.getDefaultOptions().queries, retryDelay: 0 } });
  const stop = syncQueriesWithSession(queryClient);
  onTestFinished(stop);
  if (!skipSessionRestore) void startSessionRestore();
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  const view = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { ...view, router, queryClient, user: userEvent.setup() };
}
