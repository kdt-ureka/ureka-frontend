import { act, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { endpoints } from '@/app/api/contract';
import { mockEmailVerifications } from '@/mocks/emailVerifications';
import { renderApp, server, setupAppServer } from './app-helpers';
import { fail, ok } from './http-helpers';

setupAppServer();
afterEach(() => vi.restoreAllMocks());

async function issue(view: ReturnType<typeof renderApp>, email = 'mock@example.com') {
  await view.user.type(await screen.findByLabelText('이메일'), email);
  await view.user.click(screen.getByRole('button', { name: '인증 코드 받기' }));
  await screen.findByLabelText('인증 코드');
}
async function confirm(view: ReturnType<typeof renderApp>, label = '아이디 찾기') {
  await view.user.type(screen.getByLabelText('인증 코드'), '123456');
  await view.user.click(screen.getByRole('button', { name: label }));
}
async function passwordStep() {
  const view = renderApp('/reset-password');
  await issue(view);
  await confirm(view, '다음');
  await screen.findByLabelText('새 비밀번호');
  return view;
}
async function fillPassword(view: ReturnType<typeof renderApp>, confirmation = 'NewPassword123!') {
  await view.user.type(screen.getByLabelText('새 비밀번호'), 'NewPassword123!');
  await view.user.type(screen.getByLabelText('새 비밀번호 확인'), confirmation);
}

describe('계정 복구', () => {
  it('로그인 화면의 두 링크로 각 이메일 입력 화면에 들어간다', async () => {
    const view = renderApp('/login?mode=password');
    await view.user.click(await screen.findByRole('link', { name: '아이디 찾기' }));
    expect(view.router.state.location.pathname).toBe('/find-id');
    expect(await screen.findByLabelText('이메일')).toBeInTheDocument();
    expect(screen.queryByRole('complementary', { name: /사이드/ })).not.toBeInTheDocument();
    await view.user.click(screen.getByRole('button', { name: '이전 단계로 돌아가기' }));
    await view.user.click(await screen.findByRole('link', { name: '비밀번호 재설정' }));
    expect(view.router.state.location.pathname).toBe('/reset-password');
    expect(await screen.findByRole('button', { name: '인증 코드 받기' })).toBeInTheDocument();
  });

  it('이메일을 정규화하고 같은 인증으로 아이디 찾기부터 재설정까지 이어 간다', async () => {
    let lookup: Record<string, string> | undefined;
    let changed: Record<string, string> | undefined;
    server.use(
      http.post(`*${endpoints.usernameLookups}`, async ({ request }) => {
        lookup = (await request.json()) as Record<string, string>;
        return ok({ username: 'ureka' });
      }),
      http.post(`*${endpoints.passwordResets}`, async ({ request }) => {
        changed = (await request.json()) as Record<string, string>;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const view = renderApp('/find-id');
    await issue(view, ' Mock@Example.com ');
    await confirm(view);
    expect(await screen.findByRole('heading', { name: '아이디를 찾았어요' })).toBeInTheDocument();
    expect(screen.getByText('ureka', { selector: 'strong' })).toBeInTheDocument();
    await view.user.click(screen.getByRole('button', { name: '비밀번호 재설정하기' }));
    await screen.findByLabelText('새 비밀번호');
    expect(view.router.state.location.pathname).toBe('/reset-password');
    const proof = lookup!.emailVerificationToken;
    expect(JSON.stringify(view.router.state.location)).not.toContain(proof);
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(proof);
    await fillPassword(view);
    await view.user.click(screen.getByRole('button', { name: '비밀번호 바꾸기' }));
    await waitFor(() => expect(view.router.state.location.pathname).toBe('/login'));
    expect(changed).toEqual({ email: 'mock@example.com', emailVerificationToken: proof, newPassword: 'NewPassword123!' });
    expect(fetchSpy.mock.calls.filter(([url]) => String(url).endsWith(endpoints.emailVerifications))).toHaveLength(1);
    expect(fetchSpy.mock.calls.filter(([url]) => String(url).includes('/confirmation'))).toHaveLength(1);
    expect(await screen.findByText(/비밀번호를 바꿨어요/)).toBeInTheDocument();
  });

  it('로그인에서 바로 재설정하면 이메일 인증을 먼저 하고 204 후 다시 로그인한다', async () => {
    const view = await passwordStep();
    await fillPassword(view);
    await view.user.click(screen.getByRole('button', { name: '비밀번호 바꾸기' }));
    await waitFor(() => expect(view.router.state.location.pathname).toBe('/login'));
    await view.user.type(await screen.findByLabelText('아이디 또는 이메일'), 'ureka');
    await view.user.type(screen.getByLabelText('비밀번호'), 'NewPassword123!');
    await view.user.click(screen.getByRole('button', { name: '로그인' }));
    await waitFor(() => expect(view.router.state.location.pathname).toBe('/'));
  });

  it('잘못된 이메일·인증 코드 형식은 요청을 보내지 않는다', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    const view = renderApp('/find-id');
    await view.user.type(await screen.findByLabelText('이메일'), 'invalid');
    await view.user.click(screen.getByRole('button', { name: '인증 코드 받기' }));
    expect(await screen.findByText('이메일 형식을 확인해 주세요.')).toBeInTheDocument();
    expect(spy.mock.calls.some(([url]) => String(url).endsWith(endpoints.emailVerifications))).toBe(false);
    await view.user.clear(screen.getByLabelText('이메일'));
    await issue(view);
    await view.user.type(screen.getByLabelText('인증 코드'), '123');
    await view.user.click(screen.getByRole('button', { name: '아이디 찾기' }));
    expect(await screen.findByText('인증 코드는 숫자 6자리로 입력해 주세요.')).toBeInTheDocument();
    expect(spy.mock.calls.some(([url]) => String(url).includes('/confirmation'))).toBe(false);
  });

  it('틀린 코드 400과 재발송 제한 429에서 현재 인증 단계를 유지한다', async () => {
    const view = renderApp('/find-id');
    await issue(view);
    await view.user.type(screen.getByLabelText('인증 코드'), '000000');
    await view.user.click(screen.getByRole('button', { name: '아이디 찾기' }));
    expect(await screen.findByText('인증 코드가 맞지 않아요. 다시 확인해 주세요.')).toBeInTheDocument();
    await view.user.click(screen.getByRole('button', { name: '다시 보내기' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('잠시 후 다시 시도해 주세요. 인증 코드는 1분에 한 번 받을 수 있어요.');
    await view.user.clear(screen.getByLabelText('인증 코드'));
    await confirm(view);
    expect(await screen.findByRole('heading', { name: '아이디를 찾았어요' })).toBeInTheDocument();
  });

  it('가입 여부는 발송 때 드러내지 않고 인증 후 404를 받으면 계정 없음으로 안내한다', async () => {
    const view = renderApp('/find-id');
    await issue(view, 'unknown@example.com');
    expect(screen.queryByText(/가입한 계정이 없어요/)).not.toBeInTheDocument();
    await confirm(view);
    expect(await screen.findByText('가입한 계정이 없어요. 이메일을 다시 확인해 주세요.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '인증 코드 받기' })).toBeInTheDocument();
    expect(screen.getByLabelText('이메일')).not.toHaveAttribute('readonly');
  });

  it.each(['lookup', 'reset'])('서버가 %s 인증 만료 400을 주면 인증부터 다시 안내한다', async (operation) => {
    const path = operation === 'lookup' ? endpoints.usernameLookups : endpoints.passwordResets;
    server.use(http.post(`*${path}`, () => fail(400, 'AUTH_EMAIL_NOT_VERIFIED')));
    const view = operation === 'reset' ? await passwordStep() : renderApp('/find-id');
    if (operation === 'reset') {
      await fillPassword(view);
      await view.user.click(screen.getByRole('button', { name: '비밀번호 바꾸기' }));
    } else {
      await issue(view);
      await confirm(view);
    }
    expect(await screen.findByText('인증 시간이 지났어요')).toBeInTheDocument();
    await view.user.click(screen.getByRole('button', { name: '이메일 인증 다시 하기' }));
    expect(await screen.findByRole('button', { name: '인증 코드 받기' })).toBeInTheDocument();
  });

  it('코드 확인이 5분 유효 시간을 늘리지 않고 결과에서 만료되면 인증을 지운다', async () => {
    const view = renderApp('/find-id');
    await issue(view);
    const issued = [...mockEmailVerifications.values()][0];
    await confirm(view);
    await screen.findByRole('heading', { name: '아이디를 찾았어요' });
    expect(issued.expiresAt - issued.issuedAt).toBe(300_000);
    const now = vi.spyOn(Date, 'now').mockReturnValue(issued.expiresAt + 1);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1100));
    });
    expect(await screen.findByText('인증 시간이 지났어요')).toBeInTheDocument();
    expect(screen.queryByText('ureka', { selector: 'strong' })).not.toBeInTheDocument();
    now.mockRestore();
  });

  it('조회 503 뒤에는 이미 확인한 코드를 다시 확인하지 않고 조회만 재시도한다', async () => {
    let lookups = 0;
    server.use(
      http.post(`*${endpoints.usernameLookups}`, () =>
        ++lookups === 1 ? fail(503, 'COMMON_SERVICE_UNAVAILABLE') : ok({ username: 'ureka' }),
      ),
    );
    const spy = vi.spyOn(globalThis, 'fetch');
    const view = renderApp('/find-id');
    await issue(view);
    await confirm(view);
    expect(await screen.findByRole('alert')).toHaveTextContent('다시 시도');
    await view.user.click(screen.getByRole('button', { name: '아이디 찾기' }));
    expect(await screen.findByRole('heading', { name: '아이디를 찾았어요' })).toBeInTheDocument();
    expect(lookups).toBe(2);
    expect(spy.mock.calls.filter(([url]) => String(url).includes('/confirmation'))).toHaveLength(1);
  });

  it('비밀번호 형식과 확인 불일치를 막고 서버 newPassword 오류를 같은 칸에 표시한다', async () => {
    let calls = 0;
    server.use(
      http.post(`*${endpoints.passwordResets}`, () => {
        calls++;
        return fail(400, 'COMMON_INVALID_INPUT', [{ field: 'newPassword', reason: 'INVALID_FORMAT' }]);
      }),
    );
    const view = await passwordStep();
    await view.user.type(screen.getByLabelText('새 비밀번호'), 'short');
    await view.user.click(screen.getByRole('button', { name: '비밀번호 바꾸기' }));
    expect(await screen.findByText('10~64자, 영문·숫자·특수문자 중 2종류 이상으로 입력해 주세요.')).toBeInTheDocument();
    expect(calls).toBe(0);
    await view.user.clear(screen.getByLabelText('새 비밀번호'));
    await fillPassword(view, 'different123!');
    await view.user.click(screen.getByRole('button', { name: '비밀번호 바꾸기' }));
    expect(await screen.findByText('비밀번호가 일치하지 않아요.')).toBeInTheDocument();
    expect(calls).toBe(0);
    await view.user.clear(screen.getByLabelText('새 비밀번호 확인'));
    await view.user.type(screen.getByLabelText('새 비밀번호 확인'), 'NewPassword123!');
    await view.user.click(screen.getByRole('button', { name: '비밀번호 바꾸기' }));
    expect(await screen.findByText('10~64자, 영문·숫자·특수문자 중 2종류 이상으로 입력해 주세요.')).toBeInTheDocument();
    expect(calls).toBe(1);
    expect(screen.getByLabelText('새 비밀번호')).toHaveValue('NewPassword123!');
  });

  it('복구 화면을 떠났다가 재설정으로 돌아오면 인증부터 다시 한다', async () => {
    const view = await passwordStep();
    await act(async () => {
      await view.router.navigate('/login?mode=password');
    });
    await view.user.click(await screen.findByRole('link', { name: '비밀번호 재설정' }));
    expect(await screen.findByLabelText('이메일')).toBeInTheDocument();
    expect(screen.queryByLabelText('새 비밀번호')).not.toBeInTheDocument();
  });
});
