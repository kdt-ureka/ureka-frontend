import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { endpoints } from '@/app/api/contract';
import { accepted, fail, ok, sse } from './http-helpers';

const fetchMock = vi.fn<typeof fetch>();
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
const calls = (part: string) => fetchMock.mock.calls.filter(([input]) => String(input).includes(part));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((done, failed) => {
    resolve = done;
    reject = failed;
  });
  return { promise, resolve, reject };
}

/** 모듈을 새로 불러와 브라우저 탭 하나처럼 쓴다 */
async function openTab() {
  vi.resetModules();
  return {
    session: await import('@/app/api/session'),
    client: await import('@/app/api/client'),
    chat: await import('@/app/api/chat'),
  };
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  sessionStorage.clear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('탭 간 세션', () => {
  it('비회원 탭은 다른 탭의 회원 토큰을 받지 않는다', async () => {
    const member = await openTab();
    const guest = await openTab();
    member.session.sessionStore.setState({ accessToken: 'old' });
    guest.session.sessionStore.setState({ guestToken: 'guest' });
    fetchMock.mockResolvedValue(ok({ accessToken: 'new', expiresAt: 'x' }));
    await member.session.restoreSession();
    await settle();
    expect(guest.session.sessionStore.getState()).toMatchObject({ accessToken: null, guestToken: 'guest' });
  });

  it('로그인 중인 탭은 새 access를 받아 refresh를 아낀다', async () => {
    const first = await openTab();
    const second = await openTab();
    first.session.sessionStore.setState({ accessToken: 'old' });
    second.session.sessionStore.setState({ accessToken: 'old' });
    fetchMock.mockResolvedValue(ok({ accessToken: 'new', expiresAt: 'x' }));
    await first.session.restoreSession();
    await settle();
    expect(second.session.sessionStore.getState().accessToken).toBe('new');
  });

  it('복원 중인 탭도 다른 탭의 access를 받는다', async () => {
    const first = await openTab();
    const second = await openTab();
    const pending = deferred<Response>();
    fetchMock.mockReturnValueOnce(pending.promise).mockResolvedValueOnce(ok({ accessToken: 'first-token', expiresAt: 'x' }));
    const restoring = second.session.restoreSession().catch(() => false);
    await first.session.restoreSession();
    await settle();
    expect(second.session.sessionStore.getState().accessToken).toBe('first-token');
    pending.resolve(fail(401, 'AUTH_REFRESH_TOKEN_INVALID'));
    await restoring;
  });

  it('로그아웃하면 다른 회원 탭도 비워진다', async () => {
    const first = await openTab();
    const second = await openTab();
    first.session.sessionStore.setState({ accessToken: 'a' });
    second.session.sessionStore.setState({ accessToken: 'a' });
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await first.session.logout();
    await settle();
    expect(second.session.sessionStore.getState().accessToken).toBeNull();
  });

  it('다른 탭의 새 로그인이 옛 계정 토큰을 비운다', async () => {
    const first = await openTab();
    const second = await openTab();
    second.session.sessionStore.setState({ accessToken: 'userA' });
    first.session.signIn('userB');
    await settle();
    expect(second.session.sessionStore.getState().accessToken).toBeNull();
  });

  it('로그아웃한 탭은 늦게 온 access를 받지 않는다', async () => {
    const first = await openTab();
    const second = await openTab();
    first.session.sessionStore.setState({ accessToken: 'a' });
    fetchMock.mockImplementation(async (input) =>
      String(input).includes(endpoints.tokenRefresh) ? ok({ accessToken: 'new', expiresAt: 'x' }) : new Response(null, { status: 204 }),
    );
    second.session.sessionStore.setState({ accessToken: 'a' });
    const refreshed = second.session.restoreSession();
    await first.session.logout();
    await refreshed.catch(() => {});
    await settle();
    expect(first.session.sessionStore.getState().accessToken).toBeNull();
  });

  it('다른 탭의 로그아웃이 비회원 토큰 발급을 끊지 않는다', async () => {
    const member = await openTab();
    const guest = await openTab();
    const issuing = deferred<Response>();
    fetchMock.mockReturnValueOnce(issuing.promise).mockResolvedValue(new Response(null, { status: 204 }));
    const token = guest.session.ensureGuestToken();
    member.session.sessionStore.setState({ accessToken: 'a' });
    await member.session.logout();
    await settle();
    issuing.resolve(ok({ accessToken: 'guest', expiresAt: 'x' }, 201));
    await expect(token).resolves.toBe('guest');
  });

  it('락을 기다리는 동안 도착한 토큰을 settle 뒤에 확인한다', async () => {
    const { session } = await openTab();
    session.sessionStore.setState({ accessToken: 'old' });
    vi.stubGlobal('navigator', {
      locks: {
        request: (_name: string, _options: unknown, callback: () => Promise<unknown>) => {
          setTimeout(() => session.sessionStore.setState({ accessToken: 'other-tab' }), 0);
          return callback();
        },
      },
    });
    fetchMock.mockResolvedValue(ok({ accessToken: 'mine', expiresAt: 'x' }));
    await session.restoreSession();
    expect(calls(endpoints.tokenRefresh)).toHaveLength(0);
  });

  it('락에서 깨어났을 때 로그아웃됐으면 refresh를 보내지 않는다', async () => {
    const { session } = await openTab();
    session.sessionStore.setState({ accessToken: 'old' });
    const release = deferred<void>();
    vi.stubGlobal('navigator', {
      locks: {
        request: async (_name: string, _options: unknown, callback: () => Promise<unknown>) => {
          await release.promise;
          return callback();
        },
      },
    });
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    const restoring = session.restoreSession().catch(() => false);
    await session.logout();
    fetchMock.mockClear();
    release.resolve();
    await restoring;
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('세션이 바뀐 뒤의 전송', () => {
  it('세션이 바뀌면 A의 메시지를 B로 재전송하지 않는다', async () => {
    const { session, chat } = await openTab();
    session.sessionStore.setState({ accessToken: 'userA' });
    fetchMock.mockImplementationOnce(async () => {
      session.signIn('userB');
      throw new TypeError('network');
    });
    const error = await chat.sendChatMessage({ personaId: 'p', text: '비공개', idempotencyKey: 'k' }).catch((caught) => caught);
    expect(error).toMatchObject({ code: 'SESSION_CHANGED' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('갱신 실패가 세션 변경 뒤에 도착해도 재전송되지 않는다', async () => {
    const { session, chat } = await openTab();
    session.sessionStore.setState({ accessToken: 'userA' });
    const refresh = deferred<Response>();
    fetchMock.mockImplementation(async (input) =>
      String(input).includes(endpoints.tokenRefresh) ? refresh.promise : fail(401, 'AUTH_TOKEN_EXPIRED'),
    );
    const sending = chat.sendChatMessage({ personaId: 'p', text: '비공개', idempotencyKey: 'k' }).catch((error) => error);
    await vi.waitFor(() => expect(calls(endpoints.tokenRefresh)).toHaveLength(1));
    session.signIn('userB');
    refresh.reject(new TypeError('network'));
    await expect(sending).resolves.toMatchObject({ code: 'AUTH_TOKEN_EXPIRED' });
    expect(calls('/personas/')).toHaveLength(1);
  });
});

describe('갱신 대기와 제한', () => {
  it('갱신을 기다리는 요청도 취소하면 바로 끝난다', async () => {
    const { session, client } = await openTab();
    session.sessionStore.setState({ accessToken: 'old' });
    const refresh = deferred<Response>();
    fetchMock.mockImplementation(async (input) =>
      String(input).includes(endpoints.tokenRefresh) ? refresh.promise : fail(401, 'AUTH_TOKEN_EXPIRED'),
    );
    const controller = new AbortController();
    const request = client.apiRequest('/x', { signal: controller.signal }).catch((error) => error);
    await vi.waitFor(() => expect(calls(endpoints.tokenRefresh)).toHaveLength(1));
    controller.abort();
    await expect(request).resolves.toMatchObject({ name: 'AbortError' });
    refresh.resolve(ok({ accessToken: 'new', expiresAt: 'x' }));
  });

  it('refresh 요청에 시간 제한이 있다', async () => {
    const { session } = await openTab();
    fetchMock.mockResolvedValue(ok({ accessToken: 'new', expiresAt: 'x' }));
    await session.restoreSession();
    expect(fetchMock.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it('refresh 시간 초과는 갱신 실패로 처리한다', async () => {
    const { session } = await openTab();
    fetchMock.mockImplementation(async (_input, init) => {
      const timeout = new DOMException('timed out', 'TimeoutError');
      Object.defineProperty(init?.signal, 'aborted', { value: true });
      throw timeout;
    });
    await expect(session.restoreSession()).rejects.toMatchObject({ code: 'SESSION_REFRESH_FAILED' });
  });

  it('쿨다운이 지나면 refresh를 다시 보낸다', async () => {
    const { session } = await openTab();
    vi.useFakeTimers({ toFake: ['Date'] });
    fetchMock.mockImplementation(async () => fail(503, 'COMMON_SERVICE_UNAVAILABLE'));
    await session.restoreSession().catch(() => {});
    await session.restoreSession().catch(() => {});
    expect(fetchMock).toHaveBeenCalledTimes(1);
    vi.setSystemTime(Date.now() + 30_001);
    await session.restoreSession().catch(() => {});
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('깨진 2xx', () => {
  it('복구 중 data가 null이어도 chatRequestId를 잃지 않는다', async () => {
    const { chat } = await openTab();
    fetchMock.mockImplementation(async (input) => (String(input).includes('/personas/') ? sse([accepted]) : ok(null)));
    await expect(
      chat.sendChatMessage({ personaId: 'p', text: 't', idempotencyKey: 'k', recoveryIntervalMs: 0, recoveryAttempts: 2 }),
    ).resolves.toEqual({ status: 'unknown', chatRequestId: 'chatreq_1' });
  });

  it.each(['chat', 'refresh', 'guest'])('%s의 204는 TypeError가 아니라 ApiError다', async (target) => {
    const { session, chat } = await openTab();
    fetchMock.mockImplementation(async () => new Response(null, { status: 204 }));
    const run = {
      chat: () => chat.sendChatMessage({ personaId: 'p', text: 't', idempotencyKey: 'k' }),
      refresh: () => session.restoreSession(),
      guest: () => session.ensureGuestToken(),
    }[target] as () => Promise<unknown>;
    const error = (await run().catch((caught) => caught)) as Error & { code: string };
    expect(error.name).toBe('ApiError');
    expect(error.code).toBe(target === 'refresh' ? 'SESSION_REFRESH_FAILED' : 'INVALID_RESPONSE');
  });
});
