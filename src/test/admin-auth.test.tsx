import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { asMember, renderApp, server, setupAppServer } from './app-helpers';
import { fail, ok } from './http-helpers';

setupAppServer();

const auth = '*/api/auth/v1/admin';
const administrator = { accountId: 'root-id', username: 'rootadmin', name: '관리 책임자', role: 'SUPER_ADMIN' };

describe('관리자 인증과 계정 관리', () => {
  it('전용 로그인 후 임시 비밀번호를 변경하기 전에는 장애 화면을 열지 않는다', async () => {
    let passwordChangeRequired = true;
    server.use(
      http.post(auth + '/login', async ({ request }) => {
        expect(await request.json()).toEqual({ username: 'rootadmin', password: 'Initial123!' });
        return ok({ admin: administrator, accessToken: 'mock-access-token-admin', passwordChangeRequired });
      }),
      http.get(auth + '/me', () => ok({ admin: administrator, passwordChangeRequired })),
      http.post(auth + '/password', async ({ request }) => {
        expect(await request.json()).toEqual({ newPassword: 'Updated123!' });
        passwordChangeRequired = false;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user, router } = renderApp('/admin/login');
    await user.type(await screen.findByLabelText(/^관리자 아이디\s*\*?$/), 'rootadmin');
    await user.type(screen.getByLabelText(/^비밀번호\s*\*?$/), 'Initial123!');
    await user.click(screen.getByRole('button', { name: '로그인' }));
    expect(await screen.findByRole('heading', { name: '임시 비밀번호 변경' })).toBeInTheDocument();
    await router.navigate('/admin/incidents');
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/password'));
    await user.type(await screen.findByLabelText(/^새 비밀번호\s*\*?$/), 'Updated123!');
    await user.type(screen.getByLabelText(/^새 비밀번호 확인\s*\*?$/), 'Updated123!');
    await user.click(screen.getByRole('button', { name: '비밀번호 변경' }));
    expect(await screen.findByRole('heading', { name: '감지 알림' })).toBeInTheDocument();
  });

  it('관리자 권한이 없는 회원은 전용 로그인으로 돌아간다', async () => {
    asMember();
    server.use(http.get(auth + '/me', () => fail(403, 'AUTH_FORBIDDEN')));
    renderApp('/admin/accounts');
    expect(await screen.findByRole('heading', { name: '관리자 로그인' })).toBeInTheDocument();
  });

  it('생성 응답에서 임시 비밀번호를 표시하고 목록에서 계정을 비활성화한다', async () => {
    asMember();
    const account = {
      accountId: 'operator-id',
      username: 'operator1',
      name: '운영 담당',
      role: 'ADMIN',
      status: 'ACTIVE',
      createdAt: '2026-12-11T10:00:00Z',
      lastLoginAt: null,
    };
    let created = false;
    server.use(
      http.get(auth + '/accounts', () => ok({ items: created ? [account] : [] })),
      http.post(auth + '/accounts', async ({ request }) => {
        expect(await request.json()).toEqual({ username: 'operator1', name: '운영 담당' });
        created = true;
        return ok({ account, temporaryPassword: 'Temporary123!' }, 201);
      }),
      http.patch(auth + '/accounts/operator-id', async ({ request }) => {
        expect(await request.json()).toEqual({ status: 'DISABLED' });
        account.status = 'DISABLED';
        return ok({ account });
      }),
    );
    const { user } = renderApp('/admin/accounts');
    await user.click(await screen.findByRole('button', { name: '관리자 계정 만들기' }));
    const form = await screen.findByRole('dialog', { name: '관리자 계정 만들기' });
    await user.type(within(form).getByLabelText(/^관리자 아이디\s*\*?$/), 'operator1');
    await user.type(within(form).getByLabelText(/^이름\s*\*?$/), '운영 담당');
    await user.click(within(form).getByRole('button', { name: '만들기' }));
    expect(await within(form).findByText('Temporary123!')).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: '확인' }));
    expect(screen.queryByText('Temporary123!')).not.toBeInTheDocument();
    const row = await screen.findByRole('row', { name: /operator1/ });
    await user.click(within(row).getByRole('button', { name: '비활성화' }));
    const confirmation = await screen.findByRole('dialog', { name: '관리자 계정 비활성화' });
    await user.click(within(confirmation).getByRole('button', { name: '비활성화' }));
    expect(await within(row).findByText('비활성', { exact: true })).toBeInTheDocument();
  });

  it('회원 관리는 아이디·닉네임으로 찾아 보기만 하고, 없는 값은 -로 보여 준다 (API-AUTH-023)', async () => {
    asMember();
    const queries: (string | null)[] = [];
    server.use(
      http.get(auth + '/me', () => ok({ admin: { ...administrator, role: 'ADMIN' }, passwordChangeRequired: false })),
      http.get(auth + '/users', ({ request }) => {
        const url = new URL(request.url);
        queries.push(url.searchParams.get('query'));
        const member = (userId: string, username: string, nickname: string | null, status: string, createdAt: string) => ({
          userId,
          username,
          nickname,
          emailMasked: `${username.slice(0, 2)}***@gmail.com`,
          provider: 'LOCAL',
          status,
          createdAt,
        });
        const items = [
          member('u1', 'movielover', '영화광', 'ACTIVE', '2026-12-09T12:14:00Z'),
          member('u2', 'drama2026', null, 'PENDING_SIGNUP', '2026-12-05T00:30:00Z'),
          member('u3', 'byebye01', '떠나요', 'WITHDRAWING', '2026-11-21T04:05:00Z'),
        ].filter((item) => item.username.includes(url.searchParams.get('query') ?? ''));
        return ok({ items, nextCursor: null, counts: { total: 1284 } });
      }),
    );
    const { user } = renderApp('/admin/members');
    expect(await screen.findByRole('heading', { name: '회원 관리' })).toBeInTheDocument();
    expect(await screen.findByText('전체 1,284명 · 이메일은 앞 두 글자만 보여요')).toBeInTheDocument();
    const first = screen.getByRole('row', { name: /movielover/ });
    expect(within(first).getByText('사용 중')).toBeInTheDocument();
    expect(within(first).getByText('아이디')).toBeInTheDocument();
    expect(within(first).getByText('2026.12.09 21:14')).toBeInTheDocument();
    const pending = screen.getByRole('row', { name: /drama2026/ });
    expect(within(pending).getByText('-')).toBeInTheDocument();
    expect(within(pending).getByText('가입 중')).toBeInTheDocument();
    expect(within(screen.getByRole('row', { name: /byebye01/ })).getByText('탈퇴 처리 중')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: '관리자 메뉴' })).toHaveTextContent('회원 관리');
    await user.type(screen.getByRole('searchbox', { name: '아이디·닉네임으로 찾기' }), 'drama');
    await user.click(screen.getByRole('button', { name: '찾기' }));
    await waitFor(() => expect(screen.queryByRole('row', { name: /movielover/ })).not.toBeInTheDocument());
    expect(queries.at(-1)).toBe('drama');
    expect(screen.getByText('전체 1,284명 · 이메일은 앞 두 글자만 보여요')).toBeInTheDocument();
  });
});

