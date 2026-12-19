import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { endpoints } from '@/app/api/contract';
import { sessionStore } from '@/app/api/session';
import { mockEmailVerifications } from '@/mocks/emailVerifications';
import { mockState } from '@/mocks/state';
import { asMember, renderApp, server, setupAppServer } from './app-helpers';

setupAppServer();

async function fillSignup(user: ReturnType<typeof renderApp>['user'], overrides: { username?: string; nickname?: string } = {}) {
  await user.type(await screen.findByLabelText(/이메일/), ' New@Example.com ');
  await user.click(screen.getByRole('button', { name: '인증 코드 받기' }));
  await user.type(await screen.findByLabelText(/인증 코드/), '123456');
  await user.click(screen.getByRole('button', { name: '인증 확인' }));
  await screen.findByText('이메일 인증을 완료했어요.');
  await user.type(screen.getByLabelText(/비밀번호/), 'abcde12345');
  await user.type(screen.getByLabelText(/아이디/), overrides.username ?? 'newuser');
  await user.type(screen.getByLabelText('닉네임'), overrides.nickname ?? '새회원');
}

async function agreeTerms(user: ReturnType<typeof renderApp>['user']) {
  const agreements = await screen.findByRole('region', { name: '약관 동의' });
  await user.click(await within(agreements).findByRole('checkbox', { name: /전체 약관 동의/ }));
}

describe('로그인', () => {
  it('통합 로그인 화면에서 네 제공자와 아이디·비밀번호 입력을 함께 보여준다', async () => {
    const { user, router } = renderApp('/login');
    expect(await screen.findByRole('button', { name: '카카오 계속하기' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Google 계속하기' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '네이버 계속하기' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Apple 계속하기' })).toBeInTheDocument();
    // 최근 사용 배지는 소셜 로그인이 연동되어 최근 계정 값이 생길 때만 보인다
    expect(screen.queryByText('최근에 사용했어요')).not.toBeInTheDocument();
    for (const label of ['카카오 계속하기', 'Google 계속하기', '네이버 계속하기', 'Apple 계속하기']) {
      await user.click(screen.getByRole('button', { name: label }));
      expect(await screen.findByRole('status')).toHaveTextContent('소셜 로그인은 준비 중입니다');
    }
    expect(await screen.findByLabelText('아이디')).toBeInTheDocument();
    expect(screen.getByLabelText('비밀번호')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });

  it('아이디로 로그인하면 홈으로 가고 쿠키를 받도록 보낸다', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const { user, router } = renderApp('/login');
    await user.type(await screen.findByLabelText('아이디'), ' ureka ');
    await user.type(screen.getByLabelText(/비밀번호/), 'ureka12345');
    await user.click(screen.getByRole('button', { name: '로그인' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(sessionStore.getState().accessToken).toBe('mock-access-token');
    const loginCall = fetchSpy.mock.calls.find(([input]) => String(input).endsWith(endpoints.login));
    expect(loginCall?.[1]?.credentials).toBe('include');
    fetchSpy.mockRestore();
  });

  it('이메일로도 로그인한다', async () => {
    const { user, router } = renderApp('/login');
    await user.type(await screen.findByLabelText('아이디'), 'Mock@Example.com');
    await user.type(screen.getByLabelText(/비밀번호/), 'ureka12345');
    await user.click(screen.getByRole('button', { name: '로그인' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('틀리면 코드 기준 문구를 보여주고 머문다', async () => {
    const { user, router } = renderApp('/login');
    await user.type(await screen.findByLabelText('아이디'), 'ureka');
    await user.type(screen.getByLabelText(/비밀번호/), 'wrong-password');
    await user.click(screen.getByRole('button', { name: '로그인' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('아이디나 비밀번호가 맞지 않아요.');
    expect(router.state.location.pathname).toBe('/login');
  });

  it('빈 값은 보내지 않고 입력칸 아래에 안내한다', async () => {
    let called = false;
    server.use(http.post(`*${endpoints.login}`, () => ((called = true), HttpResponse.json({}))));
    const { user } = renderApp('/login');
    await user.click(await screen.findByRole('button', { name: '로그인' }));
    expect(await screen.findByText('아이디를 입력해 주세요.')).toBeInTheDocument();
    expect(called).toBe(false);
  });

  it('입력칸을 벗어나면 형식을 안내한다', async () => {
    const { user } = renderApp('/signup');
    await user.click(await screen.findByLabelText(/이메일/));
    await user.keyboard('abc');
    await user.tab();
    expect(await screen.findByText('이메일 형식을 확인해 주세요.')).toBeInTheDocument();
  });

  it('로그인하면 이전 비회원의 캐시를 버린다', async () => {
    const { user, router, queryClient } = renderApp('/login');
    queryClient.setQueryData(['recent-searches'], [{ recentSearchId: 'r', query: '이전 사람', searchedAt: 'x' }]);
    await user.type(await screen.findByLabelText('아이디'), 'ureka');
    await user.type(screen.getByLabelText(/비밀번호/), 'ureka12345');
    await user.click(screen.getByRole('button', { name: '로그인' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(queryClient.getQueryData(['recent-searches'])).toBeUndefined();
  });
});

describe('회원가입', () => {
  it('인증과 약관 동의를 마치면 로그인되어 홈으로 간다', async () => {
    const { user, router } = renderApp('/signup');
    await fillSignup(user);
    await agreeTerms(user);
    await user.click(screen.getByRole('button', { name: '가입하기' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(mockState.users.at(-1)).toMatchObject({ email: 'new@example.com', username: 'newuser', nickname: '새회원' });
    expect(sessionStore.getState().accessToken).toBe('mock-access-token');
  });

  it('필수 약관에 모두 동의하기 전에는 가입하기 버튼을 누를 수 없다', async () => {
    const { user } = renderApp('/signup');
    await fillSignup(user);
    const submitButton = screen.getByRole('button', { name: '가입하기' });
    const agreements = await screen.findByRole('region', { name: '약관 동의' });
    const service = await within(agreements).findByRole('checkbox', { name: /서비스 이용약관/ });
    expect(submitButton).toBeDisabled();
    await user.click(service);
    expect(submitButton).toBeDisabled();
    await user.click(within(agreements).getByRole('checkbox', { name: /개인정보 처리방침/ }));
    expect(submitButton).toBeEnabled();
    await user.click(service);
    expect(submitButton).toBeDisabled();
  });

  it('선택 약관은 동의하지 않아도 agreed false로 보낸다', async () => {
    let agreements: unknown;
    server.use(
      http.post(`*${endpoints.users}`, async ({ request }) => {
        agreements = ((await request.clone().json()) as { agreements: unknown }).agreements;
        return undefined;
      }),
    );
    const { user, router } = renderApp('/signup');
    await fillSignup(user);
    const agreementsRegion = await screen.findByRole('region', { name: '약관 동의' });
    await user.click(await within(agreementsRegion).findByRole('checkbox', { name: /서비스 이용약관/ }));
    await user.click(within(agreementsRegion).getByRole('checkbox', { name: /개인정보 처리방침/ }));
    await user.click(screen.getByRole('button', { name: '가입하기' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(agreements).toEqual([
      { termId: 'term-service', agreed: true },
      { termId: 'term-privacy', agreed: true },
      { termId: 'term-marketing', agreed: false },
    ]);
  });

  it('약관을 불러오지 못하면 오류와 재시도를 보여준다', async () => {
    server.use(
      http.get(`*${endpoints.terms}`, () =>
        HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'x', details: [] } }, { status: 500 }),
      ),
    );
    renderApp('/signup');
    const agreements = await screen.findByRole('region', { name: '약관 동의' });
    expect(await within(agreements).findByRole('alert')).toHaveTextContent('잠시 문제가 생겼어요');
    expect(within(agreements).getByRole('button', { name: '다시 시도' })).toBeInTheDocument();
  });

  it('서버의 details.field 오류를 같은 입력칸 아래에 보여준다', async () => {
    const { user, router } = renderApp('/signup');
    await fillSignup(user, { username: 'ureka' });
    await agreeTerms(user);
    server.use(http.get(`*${endpoints.accountAvailability}`, () => HttpResponse.json({ data: { field: 'username', available: true } })));
    await user.click(screen.getByRole('button', { name: '가입하기' }));
    const input = await screen.findByLabelText(/아이디/);
    await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'));
    expect(input).toHaveAccessibleDescription('이미 존재하는 아이디예요.');
    expect(router.state.location.pathname).toBe('/signup');
  });

  it('입력칸을 벗어나면 아이디 중복을 안내한다', async () => {
    const { user } = renderApp('/signup');
    await user.type(await screen.findByLabelText('이메일'), 'new@example.com');
    await user.click(screen.getByRole('button', { name: '인증 코드 받기' }));
    await user.type(await screen.findByLabelText(/아이디/), 'ureka');
    await user.tab();
    expect(await screen.findByText('이미 존재하는 아이디예요.')).toBeInTheDocument();
  });

  it('가입한 이메일도 같은 발송 응답으로 인증 단계에 들어간다', async () => {
    const { user } = renderApp('/signup');
    await user.type(await screen.findByLabelText(/이메일/), 'mock@example.com');
    await user.click(screen.getByRole('button', { name: '인증 코드 받기' }));
    expect(await screen.findByLabelText('인증 코드')).toBeInTheDocument();
    expect(screen.queryByText('이미 가입한 이메일이에요.')).not.toBeInTheDocument();
  });

  it('인증 코드가 틀리면 코드 칸에 안내하고 통과시키지 않는다', async () => {
    const { user } = renderApp('/signup');
    await user.type(await screen.findByLabelText(/이메일/), 'new@example.com');
    await user.click(screen.getByRole('button', { name: '인증 코드 받기' }));
    await user.type(await screen.findByLabelText(/인증 코드/), '000000');
    await user.click(screen.getByRole('button', { name: '인증 확인' }));
    expect(await screen.findByText('인증 코드를 확인해 주세요.')).toBeInTheDocument();
    expect(screen.queryByText('이메일 인증을 완료했어요.')).not.toBeInTheDocument();
  });

  it('인증 코드를 다시 받으면 이전 입력을 지우고 새 코드를 확인할 수 있다', async () => {
    const { user } = renderApp('/signup');
    await user.type(await screen.findByLabelText('이메일'), 'new@example.com');
    await user.click(screen.getByRole('button', { name: '인증 코드 받기' }));
    const code = await screen.findByLabelText('인증 코드');
    await user.type(code, '000000');
    for (const verification of mockEmailVerifications.values()) verification.issuedAt -= 60_000;
    await user.click(screen.getByRole('button', { name: '인증 코드 다시 받기' }));
    await waitFor(() => expect(code).toHaveValue(''));
    await user.type(code, '123456');
    await user.click(screen.getByRole('button', { name: '인증 확인' }));
    expect(await screen.findByText('이메일 인증을 완료했어요.')).toBeInTheDocument();
  });

  it('이메일 인증을 완료하기 전에는 가입 요청을 보내지 않는다', async () => {
    const { user, router } = renderApp('/signup');
    await user.type(await screen.findByLabelText('이메일'), 'new@example.com');
    await user.type(screen.getByLabelText(/비밀번호/), 'abcde12345');
    await user.type(screen.getByLabelText('닉네임'), '새회원');
    await agreeTerms(user);
    await user.click(screen.getByRole('button', { name: '인증 코드 받기' }));
    await user.type(await screen.findByLabelText('아이디'), 'newuser');
    await user.click(screen.getByRole('button', { name: '가입하기' }));
    expect(await screen.findByText('이메일 인증을 완료해 주세요.')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/signup');
    expect(mockState.users).toHaveLength(1);
  });
});

describe('로그아웃과 탈퇴', () => {
  it('로그아웃하면 홈으로 가고 로그인 화면으로 튕기지 않는다', async () => {
    asMember();
    const { user, router } = renderApp('/mypage');
    await screen.findByRole('heading', { name: '계정 설정' });
    await user.click(await screen.findByRole('button', { name: '로그아웃' }));
    await waitFor(() => expect(sessionStore.getState().accessToken).toBeNull());
    expect(router.state.location.pathname).toBe('/');
    expect(await screen.findByText('로그아웃했어요.')).toBeInTheDocument();
    expect(mockState.currentUserId).toBeNull();
  });

  it('서버 폐기를 확인하지 못하면 완료라고 단정하지 않는다', async () => {
    asMember();
    server.use(http.post(`*${endpoints.logout}`, () => HttpResponse.json({}, { status: 500 })));
    const { user } = renderApp('/mypage');
    await screen.findByRole('heading', { name: '계정 설정' });
    await user.click(await screen.findByRole('button', { name: '로그아웃' }));
    expect(await screen.findByText('이 브라우저에서는 로그아웃했지만 서버 확인에 실패했어요.')).toBeInTheDocument();
  });

  it('탈퇴를 확인하면 삭제하고 결과를 안내하며 로그인 상태를 해제한다', async () => {
    asMember();
    const { user, router } = renderApp('/mypage');
    await user.click(await screen.findByRole('button', { name: '회원 탈퇴' }));
    const dialog = await screen.findByRole('dialog', { name: '회원 탈퇴' });
    await user.type(within(dialog).getByLabelText(/이메일/), 'mock@example.com');
    await user.type(within(dialog).getByLabelText(/비밀번호/), 'ureka12345');
    await user.click(within(dialog).getByRole('button', { name: '확인' }));
    const done = await screen.findByRole('dialog', { name: '회원 탈퇴가 완료되었습니다' });
    await user.click(within(done).getByRole('button', { name: '확인' }));
    await waitFor(() => expect(sessionStore.getState().accessToken).toBeNull());
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(mockState.users.some((item) => item.userId === 'mock-user')).toBe(false);
  });

  it('탈퇴 비밀번호 재확인: 이메일·비밀번호를 비우면 탈퇴하지 않고 안내한다', async () => {
    asMember();
    const { user } = renderApp('/mypage');
    await user.click(await screen.findByRole('button', { name: '회원 탈퇴' }));
    const dialog = await screen.findByRole('dialog', { name: '회원 탈퇴' });
    expect(within(dialog).getByText('비밀번호 재확인')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: '확인' }));
    expect(await within(dialog).findByText('비밀번호를 입력해 주세요.')).toBeInTheDocument();
    expect(mockState.users).toHaveLength(1);
  });

  it('탈퇴 취소는 아무것도 지우지 않는다', async () => {
    asMember();
    const { user } = renderApp('/mypage');
    await user.click(await screen.findByRole('button', { name: '회원 탈퇴' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: '닫기' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockState.users).toHaveLength(1);
  });

  it('탈퇴 실패를 완료로 표시하지 않고 로그인을 유지한다', async () => {
    asMember();
    server.use(
      http.delete(`*${endpoints.me}`, () =>
        HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'x', details: [] } }, { status: 500 }),
      ),
    );
    const { user, router } = renderApp('/mypage');
    await user.click(await screen.findByRole('button', { name: '회원 탈퇴' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/이메일/), 'ureka@example.com');
    await user.type(within(dialog).getByLabelText(/비밀번호/), 'ureka12345');
    await user.click(within(dialog).getByRole('button', { name: '확인' }));
    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent('잠시 문제가 생겼어요');
    expect(router.state.location.pathname).toBe('/mypage');
    expect(sessionStore.getState().accessToken).toBe('mock-access-token');
    expect(screen.queryByRole('dialog', { name: '회원 탈퇴가 완료되었습니다' })).not.toBeInTheDocument();
  });

  it('닉네임을 저장하면 프로필이 바뀌고 중복이면 입력칸 아래에 안내한다', async () => {
    asMember();
    mockState.users.push({ userId: 'u2', username: 'other', nickname: '다른이', email: 'o@example.com', password: 'x' });
    const { user } = renderApp('/mypage');
    await user.click(await screen.findByRole('button', { name: '프로필 수정' }));
    const dialog = await screen.findByRole('dialog', { name: '프로필 수정' });
    // PD 리뷰(#119): 열자마자 이름 칸에 포커스를 두지 않는다
    expect(dialog).toHaveFocus();
    const input = within(dialog).getByLabelText('이름');
    await waitFor(() => expect(input).toHaveValue('규'));
    await user.clear(input);
    await user.type(input, '다른이');
    await user.click(within(dialog).getByRole('button', { name: '수정하기' }));
    expect(await screen.findByText('이미 사용 중인 닉네임이에요.')).toBeInTheDocument();
    await user.clear(input);
    await user.type(input, '새이름');
    await user.click(within(dialog).getByRole('button', { name: '수정하기' }));
    await waitFor(() => expect(mockState.users[0].nickname).toBe('새이름'));
    expect(await screen.findByText('프로필이 수정되었습니다')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: '프로필 수정' })).not.toBeInTheDocument();
  });

  it('프로필을 불러오지 못하면 재시도를 보여준다', async () => {
    asMember();
    server.use(
      http.get(`*${endpoints.me}`, () =>
        HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'x', details: [] } }, { status: 500 }),
      ),
    );
    renderApp('/mypage');
    expect(await screen.findByRole('button', { name: '다시 시도' })).toBeInTheDocument();
  });
});
