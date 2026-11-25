import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, classifyApiError } from '@/app/api/ApiError';
import { botCheckStore, botCheckUnavailable, settleBotCheck } from '@/app/api/botCheck';
import { endpoints } from '@/app/api/contract';
import { createQueryClient } from '@/app/api/queryClient';
import { ensureGuestToken, sessionStore, signIn } from '@/app/api/session';
import { BotCheckHost } from '@/app/BotCheckHost';
import { sendEmailCode } from '@/features/auth/api';
import { fail, ok } from './http-helpers';

const fetchMock = vi.fn<typeof fetch>();
const SITE_KEY = '1x00000000000000000000AA';
const guestCalls = () => fetchMock.mock.calls.filter(([url]) => String(url).endsWith(endpoints.guestTokens));

/** 확인 창이 열릴 때까지 기다린다. 위젯 대신 settleBotCheck로 결과를 넘긴다 */
const waitForBotCheck = () => vi.waitFor(() => expect(botCheckStore.getState().open).toBe(true));

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  sessionStorage.clear();
  signIn('reset');
  sessionStore.setState({ accessToken: null, guestToken: null });
  botCheckStore.setState({ open: false, needsInteraction: false });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('비회원 토큰 봇 확인 (auth#44)', () => {
  it('사이트 키가 없으면 확인 없이 본문 없이 보낸다', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', '');
    fetchMock.mockResolvedValue(ok({ accessToken: 'guest_1' }));
    await expect(ensureGuestToken()).resolves.toBe('guest_1');
    expect(botCheckStore.getState().open).toBe(false);
    expect(guestCalls()).toHaveLength(1);
    expect(guestCalls()[0][1]?.body).toBeUndefined();
  });

  it('사이트 키가 있으면 위젯 토큰을 JSON 본문에 싣는다', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', SITE_KEY);
    fetchMock.mockResolvedValue(ok({ accessToken: 'guest_1' }));
    const issued = ensureGuestToken();
    await waitForBotCheck();
    settleBotCheck({ token: 'ts_1' });
    await expect(issued).resolves.toBe('guest_1');
    const init = guestCalls()[0][1];
    expect(init?.body).toBe(JSON.stringify({ turnstileToken: 'ts_1' }));
    expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json');
  });

  it('AUTH_BOT_CHECK_FAILED면 새 토큰으로 한 번만 다시 보낸다', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', SITE_KEY);
    fetchMock.mockResolvedValueOnce(fail(400, 'AUTH_BOT_CHECK_FAILED')).mockResolvedValueOnce(ok({ accessToken: 'guest_2' }));
    const issued = ensureGuestToken();
    await waitForBotCheck();
    settleBotCheck({ token: 'ts_1' });
    await waitForBotCheck();
    settleBotCheck({ token: 'ts_2' });
    await expect(issued).resolves.toBe('guest_2');
    expect(guestCalls().map(([, init]) => init?.body)).toEqual([
      JSON.stringify({ turnstileToken: 'ts_1' }),
      JSON.stringify({ turnstileToken: 'ts_2' }),
    ]);
  });

  it('두 번째도 AUTH_BOT_CHECK_FAILED면 재시도 안내 오류로 끝낸다', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', SITE_KEY);
    fetchMock.mockImplementation(async () => fail(400, 'AUTH_BOT_CHECK_FAILED'));
    const issued = ensureGuestToken().catch((caught: unknown) => caught);
    await waitForBotCheck();
    settleBotCheck({ token: 'ts_1' });
    await waitForBotCheck();
    settleBotCheck({ token: 'ts_2' });
    const error = await issued;
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code: 'AUTH_BOT_CHECK_FAILED' });
    expect(classifyApiError(error as ApiError)).toBe('retryable');
    expect(guestCalls()).toHaveLength(2);
    expect(botCheckStore.getState().open).toBe(false);
  });

  it('사이트 키 없이 AUTH_BOT_CHECK_FAILED면 같은 요청을 되풀이하지 않는다', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', '');
    fetchMock.mockResolvedValue(fail(400, 'AUTH_BOT_CHECK_FAILED'));
    await expect(ensureGuestToken()).rejects.toMatchObject({ code: 'AUTH_BOT_CHECK_FAILED' });
    expect(guestCalls()).toHaveLength(1);
  });

  it('503이면 다시 보내지 않고 재시도 안내 오류로 끝낸다', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', SITE_KEY);
    fetchMock.mockResolvedValue(fail(503, 'COMMON_SERVICE_UNAVAILABLE'));
    const issued = ensureGuestToken().catch((caught: unknown) => caught);
    await waitForBotCheck();
    settleBotCheck({ token: 'ts_1' });
    const error = await issued;
    expect(error).toMatchObject({ status: 503, code: 'COMMON_SERVICE_UNAVAILABLE' });
    expect(classifyApiError(error as ApiError)).toBe('retryable');
    expect(guestCalls()).toHaveLength(1);
  });

  it('위젯 오류면 BOT_CHECK_UNAVAILABLE이고 발급 요청을 보내지 않는다', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', SITE_KEY);
    const issued = ensureGuestToken().catch((caught: unknown) => caught);
    await waitForBotCheck();
    settleBotCheck({ error: botCheckUnavailable() });
    const error = await issued;
    expect(error).toMatchObject({ code: 'BOT_CHECK_UNAVAILABLE' });
    expect(classifyApiError(error as ApiError)).toBe('retryable');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('비회원 토큰 주소는 session.ts에서만 부른다 (화면이 봇 확인을 건너뛰지 못하게)', () => {
    const root = join(process.cwd(), 'src');
    const skip = new Set(['test', 'mocks']);
    const users: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) {
          if (dir !== root || !skip.has(name)) walk(path);
        } else if (/\.(ts|tsx)$/.test(name) && readFileSync(path, 'utf8').includes('endpoints.guestTokens')) {
          users.push(relative(process.cwd(), path));
        }
      }
    };
    walk(root);
    expect(users).toEqual([join('src', 'app', 'api', 'session.ts')]);
  });
});

describe('인증 메일 발송 봇 가드 (auth#44)', () => {
  const mailCalls = () => fetchMock.mock.calls.filter(([url]) => String(url).endsWith(endpoints.emailVerifications));
  const sent = { verificationId: 'v1', expiresAt: '2026-11-24T00:05:00Z' };

  it('사이트 키가 없으면 확인 없이 이메일만 보낸다', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', '');
    fetchMock.mockResolvedValue(ok(sent, 202));
    await expect(sendEmailCode('a@example.com')).resolves.toMatchObject(sent);
    expect(botCheckStore.getState().open).toBe(false);
    expect(mailCalls()[0][1]?.body).toBe(JSON.stringify({ email: 'a@example.com' }));
  });

  it('사이트 키가 있으면 확인 토큰을 같이 보낸다', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', SITE_KEY);
    fetchMock.mockResolvedValue(ok(sent, 202));
    const sending = sendEmailCode('a@example.com');
    await waitForBotCheck();
    settleBotCheck({ token: 'ts_1' });
    await expect(sending).resolves.toMatchObject(sent);
    expect(mailCalls()[0][1]?.body).toBe(JSON.stringify({ email: 'a@example.com', turnstileToken: 'ts_1' }));
  });

  it('AUTH_BOT_CHECK_FAILED면 새 토큰으로 한 번만 다시 보내고, 또 실패면 그 오류로 끝낸다', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', SITE_KEY);
    fetchMock.mockImplementation(async () => fail(400, 'AUTH_BOT_CHECK_FAILED'));
    const sending = sendEmailCode('a@example.com').catch((caught: unknown) => caught);
    await waitForBotCheck();
    settleBotCheck({ token: 'ts_1' });
    await waitForBotCheck();
    settleBotCheck({ token: 'ts_2' });
    await expect(sending).resolves.toMatchObject({ status: 400, code: 'AUTH_BOT_CHECK_FAILED' });
    expect(mailCalls().map(([, init]) => JSON.parse(String(init?.body)).turnstileToken)).toEqual(['ts_1', 'ts_2']);
  });

  it('확인 창을 취소하면 메일 요청을 보내지 않는다', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', SITE_KEY);
    const sending = sendEmailCode('a@example.com').catch((caught: unknown) => caught);
    await waitForBotCheck();
    settleBotCheck({ error: new ApiError({ status: 0, code: 'BOT_CHECK_CANCELLED', message: '' }) });
    await expect(sending).resolves.toMatchObject({ code: 'BOT_CHECK_CANCELLED' });
    expect(mailCalls()).toHaveLength(0);
  });
});

describe('BotCheckHost', () => {
  type Options = { appearance?: string; callback: (token: string) => void; 'before-interactive-callback'?: () => void };
  const fakeTurnstile = (render: (options: Options, call: number) => void) => {
    let call = 0;
    const turnstile = {
      render: vi.fn((_container: HTMLElement, options: Options) => {
        call += 1;
        const current = call;
        setTimeout(() => render(options, current));
        return `w${current}`;
      }),
      reset: vi.fn(),
      remove: vi.fn(),
    };
    vi.stubGlobal('turnstile', turnstile);
    return turnstile;
  };

  it('바로 통과하면 확인 창 없이 발급한다', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', SITE_KEY);
    const turnstile = fakeTurnstile((options) => options.callback('ts_widget'));
    fetchMock.mockResolvedValue(ok({ accessToken: 'guest_1' }));
    render(<BotCheckHost />);
    let issued!: Promise<string>;
    act(() => {
      issued = ensureGuestToken();
    });
    await expect(issued).resolves.toBe('guest_1');
    expect(turnstile.render).toHaveBeenCalledTimes(1);
    expect(turnstile.render.mock.calls[0][1]).toMatchObject({ sitekey: SITE_KEY, appearance: 'interaction-only' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(turnstile.remove).toHaveBeenCalledWith('w1');
  });

  it('체크가 필요하면 그때 확인 창을 띄우고, 체크한 토큰으로 발급한다', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', SITE_KEY);
    const turnstile = fakeTurnstile((options, call) => {
      if (call === 1) options['before-interactive-callback']?.();
    });
    fetchMock.mockResolvedValue(ok({ accessToken: 'guest_1' }));
    render(<BotCheckHost />);
    let issued!: Promise<string>;
    act(() => {
      issued = ensureGuestToken();
    });
    expect(await screen.findByRole('dialog', { name: '사람인지 확인해 주세요' })).toBeInTheDocument();
    // 보이지 않던 위젯은 지우고, 창 안에서 체크박스가 보이는 위젯으로 다시 돌린다
    await vi.waitFor(() => expect(turnstile.render).toHaveBeenCalledTimes(2));
    expect(turnstile.remove).toHaveBeenCalledWith('w1');
    expect(turnstile.render.mock.calls[1][1]).toMatchObject({ appearance: 'always' });
    // 체크박스가 그려지기 전에는 '불러오는 중'을 보여 준다
    expect(screen.getByText('불러오는 중…')).toBeInTheDocument();
    act(() => turnstile.render.mock.calls[1][1]['before-interactive-callback']?.());
    expect(screen.queryByText('불러오는 중…')).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    act(() => turnstile.render.mock.calls[1][1].callback('ts_checked'));
    await expect(issued).resolves.toBe('guest_1');
    expect(guestCalls()[0][1]?.body).toBe(JSON.stringify({ turnstileToken: 'ts_checked' }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('창을 닫으면 BOT_CHECK_CANCELLED로 끝낸다', async () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', SITE_KEY);
    fakeTurnstile((options, call) => {
      if (call === 1) options['before-interactive-callback']?.();
    });
    render(<BotCheckHost />);
    let issued!: Promise<unknown>;
    act(() => {
      issued = ensureGuestToken().catch((caught: unknown) => caught);
    });
    await userEvent.click(await screen.findByRole('button', { name: '취소' }));
    await expect(issued).resolves.toMatchObject({ code: 'BOT_CHECK_CANCELLED' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('화면 자동 재시도', () => {
  // 브라우저 확인(11/23)에서 찾은 문제: 길목의 1회 재시도에 화면의 자동 재시도 2회가 겹쳐 거절 요청이 6번 나갔다
  it('봇 확인 오류는 화면이 자동으로 다시 시도하지 않는다', () => {
    const retry = createQueryClient().getDefaultOptions().queries?.retry as (count: number, error: unknown) => boolean;
    for (const code of ['AUTH_BOT_CHECK_FAILED', 'BOT_CHECK_UNAVAILABLE', 'BOT_CHECK_CANCELLED']) {
      expect(retry(0, new ApiError({ status: code === 'AUTH_BOT_CHECK_FAILED' ? 400 : 0, code, message: '' }))).toBe(false);
    }
    // 다른 재시도 대상은 그대로다
    expect(retry(0, new ApiError({ status: 503, code: 'COMMON_SERVICE_UNAVAILABLE', message: '' }))).toBe(true);
  });
});
