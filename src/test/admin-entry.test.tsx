import { act, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { endpoints } from '@/app/api/contract';
import { sessionStore } from '@/app/api/session';
import { asMember, renderApp, server, setupAppServer } from './app-helpers';

setupAppServer();

function token(roles: unknown): string {
  return `eyJhbGciOiJSUzI1NiJ9.${btoa(JSON.stringify({ typ: 'access', exp: Math.floor(Date.now() / 1000) + 900, roles }))}.signature`;
}

function refreshWith(accessToken: string) {
  server.use(http.post(`*${endpoints.tokenRefresh}`, () => HttpResponse.json({ data: { accessToken }, meta: {} })));
}

describe('마이페이지 관리자 진입', () => {
  it('관리자는 장애 목록으로 문서를 요청하는 관리자 링크를 본다', async () => {
    asMember();
    refreshWith(token(['USER', 'ADMIN']));
    const { user, router } = renderApp('/mypage');
    const link = await screen.findByRole('link', { name: '관리자' });
    const settings = screen.getByRole('region', { name: '계정 설정' });
    expect(within(settings).getByRole('link', { name: '관리자' })).toBe(link);
    expect(within(settings).getByRole('button', { name: '페르소나 관리' })).toBeInTheDocument();
    expect(within(settings).getByRole('button', { name: '약관 보기' })).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/admin/incidents');
    expect(link).not.toHaveAttribute('target');
    // React의 SPA 이동으로 가로채지 않는지 확인하고, jsdom의 실제 문서 이동만 막는다.
    let intercepted = true;
    const observe = (event: MouseEvent) => {
      intercepted = event.defaultPrevented;
      event.preventDefault();
    };
    document.addEventListener('click', observe, { once: true });
    try {
      await user.click(link);
      expect(intercepted).toBe(false);
      expect(router.state.location.pathname).toBe('/mypage');
    } finally {
      document.removeEventListener('click', observe);
    }
  });

  it.each([{ roles: ['USER'] }, { roles: [] }, { roles: 'ADMIN' }, { roles: [123, 'ADMIN'] }])(
    '일반 회원이나 잘못된 역할 $roles에는 숨긴다',
    async ({ roles }) => {
      asMember();
      refreshWith(token(roles));
      renderApp('/mypage');
      await screen.findByRole('heading', { name: '계정 설정' });
      expect(screen.queryByRole('link', { name: '관리자' })).not.toBeInTheDocument();
    },
  );

  it('비회원은 마이페이지 진입 시 로그인으로 이동하고 관리자 링크가 없다', async () => {
    const { router } = renderApp('/mypage');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(screen.queryByRole('link', { name: '관리자' })).not.toBeInTheDocument();
  });

  it('세션 복원을 기다리고 갱신된 역할과 로그아웃을 반영한다', async () => {
    asMember();
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    server.use(
      http.post(`*${endpoints.tokenRefresh}`, async () => {
        await gate;
        return HttpResponse.json({ data: { accessToken: token(['ADMIN']) }, meta: {} });
      }),
    );
    const { user } = renderApp('/mypage');
    expect(screen.queryByRole('link', { name: '관리자' })).not.toBeInTheDocument();
    release();
    await screen.findByRole('link', { name: '관리자' });
    act(() => sessionStore.setState({ accessToken: token(['USER']) }));
    expect(screen.queryByRole('link', { name: '관리자' })).not.toBeInTheDocument();
    act(() => sessionStore.setState({ accessToken: token(['ADMIN']) }));
    await screen.findByRole('link', { name: '관리자' });
    const logoutButtons = screen.getAllByRole('button', { name: '로그아웃' });
    await user.click(logoutButtons[logoutButtons.length - 1]);
    await waitFor(() => expect(sessionStore.getState().accessToken).toBeNull());
    expect(screen.queryByRole('link', { name: '관리자' })).not.toBeInTheDocument();
  });
});
