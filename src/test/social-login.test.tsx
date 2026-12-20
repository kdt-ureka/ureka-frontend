import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { endpoints } from '@/app/api/contract';
import { sessionStore } from '@/app/api/session';
import { noticeStore } from '@/app/notice';
import * as social from '@/features/auth/social';
import { seedSocialMember, seedSocialSignup } from '@/mocks/scenarios/auth';
import { mockState } from '@/mocks/state';
import { asMember, renderApp, server, setupAppServer } from './app-helpers';

vi.mock('@/features/auth/social', async (importActual) => {
  const actual = await importActual<typeof import('@/features/auth/social')>();
  // jsdom은 페이지 이동을 못 한다. 돌아갈 곳을 적는 것까지만 진짜로 한다
  return { ...actual, startSocialLogin: vi.fn((_provider: string, returnTo: unknown) => actual.rememberReturn(returnTo)) };
});

setupAppServer();
beforeEach(() => {
  vi.mocked(social.startSocialLogin).mockClear();
  vi.unstubAllEnvs();
});

const notice = () => noticeStore.getState().message;
const callback = (query: string) => `/sso/callback?${query}`;
const SIGNUP = callback('result=SIGNUP_REQUIRED&provider=google');

async function agree(user: ReturnType<typeof renderApp>['user']) {
  const agreements = await screen.findByRole('region', { name: '약관 동의' });
  await user.click(await within(agreements).findByRole('checkbox', { name: /전체 약관 동의/ }));
}

describe('소셜 로그인 시작', () => {
  it('누른 제공자로 시작하고, 마치면 처음 가려던 화면으로 간다', async () => {
    const first = renderApp('/mypage');
    await first.user.click(await screen.findByRole('button', { name: '네이버 계속하기' }));
    expect(social.startSocialLogin).toHaveBeenCalledWith('naver', { from: '/mypage' });
    first.unmount();

    asMember();
    const second = renderApp(callback('result=LOGIN&provider=naver'));
    await waitFor(() => expect(second.router.state.location.pathname).toBe('/mypage'));
    expect(notice()).toBe('로그인했어요.');
    expect(sessionStorage.getItem('ureka.social.return')).toBeNull();
  });

  it('구글은 이동하기 전에 받는 항목·목적·미완료 보관 기간을 먼저 보여 주고, 확인해야 시작한다', async () => {
    const { user } = renderApp('/login');
    await user.click(await screen.findByRole('button', { name: 'Google 계속하기' }));
    const dialog = await screen.findByRole('dialog', { name: '구글 로그인 전에 확인해 주세요' });
    expect(social.startSocialLogin).not.toHaveBeenCalled();
    expect(within(dialog).getByText(/구글 계정 식별값/)).toBeInTheDocument();
    expect(within(dialog).getByText(/구글이 제공하는 경우 이메일/)).toBeInTheDocument();
    expect(within(dialog).getByText(/구글 비밀번호는 받지 않아요/)).toBeInTheDocument();
    expect(within(dialog).getByText(/닉네임 입력과 약관 동의 전에도 이 정보가 임시로 저장/)).toBeInTheDocument();
    expect(within(dialog).getByText(/7일이 지난 뒤 삭제해요/)).toBeInTheDocument();
    // 정확히 7일째에 지운다고 단정하지 않는다
    expect(within(dialog).getByText(/7일이 지난 직후가 아닐 수 있어요/)).toBeInTheDocument();
    expect(within(dialog).queryByText(/정확히/)).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: '확인하고 구글로 계속하기' }));
    expect(social.startSocialLogin).toHaveBeenCalledWith('google', null);
    expect(screen.queryByRole('dialog', { name: '구글 로그인 전에 확인해 주세요' })).not.toBeInTheDocument();
  });

  it('구글 안내에서 취소하면 구글로 이동하지 않는다', async () => {
    const { user } = renderApp('/login');
    await user.click(await screen.findByRole('button', { name: 'Google 계속하기' }));
    const dialog = await screen.findByRole('dialog', { name: '구글 로그인 전에 확인해 주세요' });
    await user.click(within(dialog).getByRole('button', { name: '취소' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(social.startSocialLogin).not.toHaveBeenCalled();
  });

  it('서버 경로는 API 명세와 같다', () => {
    expect(endpoints.ssoAuthorize('google')).toBe('/api/auth/v1/sso/google/authorize');
    expect(endpoints.ssoSignup).toBe('/api/auth/v1/sso/signup');
  });

  it('VITE_SOCIAL_PROVIDERS에 적은 제공자만 보이고, 서버에 없는 제공자는 적어도 안 보인다', () => {
    expect(social.loginProviders()).toEqual(['google', 'naver']);
    vi.stubEnv('VITE_SOCIAL_PROVIDERS', 'naver, kakao');
    expect(social.loginProviders()).toEqual(['naver']);
  });

  it('소셜로 로그인한 브라우저에는 최근 사용 배지가 보인다', async () => {
    asMember();
    const first = renderApp(callback('result=LOGIN&provider=google'));
    await waitFor(() => expect(first.router.state.location.pathname).toBe('/'));
    first.unmount();
    mockState.currentUserId = null;
    sessionStore.setState({ accessToken: null });
    renderApp('/login');
    expect(await screen.findByText('최근에 사용했어요')).toBeInTheDocument();
  });
});

describe('소셜 로그인에서 돌아왔을 때의 실패', () => {
  it.each([
    ['SSO_INVALID_STATE', '소셜 로그인을 마치지 못했어요. 다시 시도해 주세요.'],
    ['SSO_PROVIDER_ERROR', '소셜 로그인을 마치지 못했어요. 다시 시도해 주세요.'],
    ['SSO_TEMPORARILY_UNAVAILABLE', '소셜 로그인을 마치지 못했어요. 다시 시도해 주세요.'],
    ['SSO_PROVIDER_UNAVAILABLE', '지금은 이 소셜 로그인을 쓸 수 없어요. 다른 방법으로 로그인해 주세요.'],
    ['SSO_ACCOUNT_UNAVAILABLE', '탈퇴 처리 중인 계정이라 로그인할 수 없어요.'],
    ['<b>모르는 값</b>', '소셜 로그인을 마치지 못했어요. 다시 시도해 주세요.'],
  ])('%s이면 로그인 화면에서 안내한다', async (code, message) => {
    const { router } = renderApp(callback(`result=ERROR&provider=google&error=${encodeURIComponent(code)}`));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(notice()).toBe(message);
  });

  it('사용자가 취소했으면 안내 없이 로그인 화면으로 가고, 가려던 곳은 기억한다', async () => {
    social.rememberReturn({ from: '/mypage' });
    const { router } = renderApp(callback('result=ERROR&provider=google&error=SSO_ACCESS_DENIED'));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(notice()).toBeNull();
    expect(router.state.location.state).toEqual({ from: '/mypage' });
  });

  it('LOGIN인데 쿠키가 없으면 로그인 화면에서 다시 시도하라고 한다', async () => {
    const { router } = renderApp(callback('result=LOGIN&provider=google'));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(notice()).toBe('소셜 로그인을 마치지 못했어요. 다시 시도해 주세요.');
  });

  it('LOGIN 뒤 토큰 재발급이 장애면 다시 시도할 수 있다', async () => {
    server.use(http.post(`*${endpoints.tokenRefresh}`, () => HttpResponse.json({}, { status: 503 }), { once: true }));
    asMember();
    const { user, router } = renderApp(callback('result=LOGIN&provider=google'));
    await user.click(await screen.findByRole('button', { name: '다시 시도' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('밖으로 나가는 돌아갈 주소는 쓰지 않는다', async () => {
    social.rememberReturn({ from: '//evil.example.com' });
    asMember();
    const { router } = renderApp(callback('result=LOGIN&provider=google'));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });
});

describe('소셜 첫 가입', () => {
  it('닉네임과 약관만 받아 가입을 끝내고 처음 가려던 화면으로 간다', async () => {
    seedSocialSignup();
    social.rememberReturn({ from: '/mypage' });
    let sent: unknown;
    server.events.on('request:start', async ({ request }) => {
      if (request.url.endsWith(endpoints.ssoSignup)) sent = await request.clone().json();
    });
    const { user, router } = renderApp(SIGNUP);
    await user.type(await screen.findByLabelText('닉네임'), '새회원');
    await agree(user);
    await user.click(screen.getByRole('button', { name: '가입하기' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/mypage'));
    server.events.removeAllListeners();
    expect(sessionStore.getState().accessToken).toBeTruthy();
    // 방금 최신 약관에 동의했으므로 이미 효력이 생긴 변경을 다시 안내하지 않는다
    expect(localStorage.getItem('ureka.termsSeenAt')).not.toBeNull();
    expect(sent).toMatchObject({ nickname: '새회원' });
    expect((sent as { agreements: { agreed: boolean }[] }).agreements.every((item) => item.agreed)).toBe(true);
    expect(await screen.findByText(/소셜 로그인 · example@eureka.com/)).toBeInTheDocument();
  });

  it('필수 약관에 동의하지 않으면 보내지 않는다', async () => {
    seedSocialSignup();
    const { user, router } = renderApp(SIGNUP);
    await user.type(await screen.findByLabelText('닉네임'), '새회원');
    await screen.findByRole('checkbox', { name: /전체 약관 동의/ });
    await user.click(screen.getByRole('button', { name: '가입하기' }));
    expect(await screen.findByText('필수 약관에 동의해 주세요.')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/sso/callback');
    expect(mockState.socialSignup).not.toBeNull();
  });

  it('이미 쓰는 닉네임이면 칸을 벗어날 때 알리고, 고쳐서 가입할 수 있다', async () => {
    mockState.users.push({ userId: 'u', username: 'taken', nickname: '먼저온', email: 'a@example.com', password: 'x' });
    seedSocialSignup();
    const { user, router } = renderApp(SIGNUP);
    const nickname = await screen.findByLabelText('닉네임');
    await user.type(nickname, '먼저온');
    await user.tab();
    expect(await screen.findByText('이미 사용 중인 닉네임이에요.')).toBeInTheDocument();
    await user.clear(nickname);
    await user.type(nickname, '나중온');
    await agree(user);
    await user.click(screen.getByRole('button', { name: '가입하기' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('가입 쿠키가 만료됐으면 로그인 화면에서 다시 하라고 한다', async () => {
    const { user, router } = renderApp(SIGNUP);
    await user.type(await screen.findByLabelText('닉네임'), '새회원');
    await agree(user);
    await user.click(screen.getByRole('button', { name: '가입하기' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(notice()).toBe('가입 시간이 지났어요. 소셜 로그인부터 다시 해 주세요.');
  });

  it('약관이 바뀌었으면 동의를 지우고 다시 받는다', async () => {
    seedSocialSignup();
    server.use(
      http.post(`*${endpoints.ssoSignup}`, () =>
        HttpResponse.json(
          { error: { code: 'AUTH_TERM_VERSION_CHANGED', message: '', details: [] }, meta: { requestId: 'r' } },
          { status: 409 },
        ),
      ),
    );
    const { user } = renderApp(SIGNUP);
    await user.type(await screen.findByLabelText('닉네임'), '새회원');
    await agree(user);
    await user.click(screen.getByRole('button', { name: '가입하기' }));
    expect(await screen.findByText('약관이 변경되었어요. 약관을 다시 확인해 주세요.')).toBeInTheDocument();
    expect(await screen.findByRole('checkbox', { name: /전체 약관 동의/ })).not.toBeChecked();
  });
});

describe('소셜 회원의 마이페이지', () => {
  it('비밀번호를 묻지 않고 탈퇴할 수 있다', async () => {
    seedSocialMember();
    const { user } = renderApp('/mypage');
    await user.click(await screen.findByRole('button', { name: '회원 탈퇴' }));
    const dialog = await screen.findByRole('dialog', { name: '회원 탈퇴' });
    expect(within(dialog).queryByLabelText(/비밀번호/)).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: '확인' }));
    expect(await screen.findByRole('dialog', { name: '회원 탈퇴가 완료되었습니다' })).toBeInTheDocument();
    expect(mockState.users.some((item) => item.userId === 'story-social-user')).toBe(false);
  });

  it('이메일이 없어도 화면이 열린다', async () => {
    seedSocialMember();
    mockState.users.find((item) => item.userId === 'story-social-user')!.email = null;
    const { user } = renderApp('/mypage');
    expect(await screen.findByText('소셜 로그인')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '프로필 수정' }));
    expect(within(await screen.findByRole('dialog', { name: '프로필 수정' })).queryByText('이메일')).not.toBeInTheDocument();
  });
});
