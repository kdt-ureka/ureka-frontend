import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, classifyApiError } from '@/app/api/ApiError';
import { sendChatMessage } from '@/app/api/chat';
import { apiRequest } from '@/app/api/client';
import { endpoints } from '@/app/api/contract';
import { ensureGuestToken, logout, restoreSession, sessionStore, signIn } from '@/app/api/session';
import { parseSseStream } from '@/app/api/sse';
import { accepted, done, fail, frame, ok, sse } from './http-helpers';

const fetchMock = vi.fn<typeof fetch>();

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => (resolve = done));
  return { promise, resolve };
}
const calls = (part: string) => fetchMock.mock.calls.filter(([input]) => String(input).includes(part));
const authOf = (call: number) => new Headers(fetchMock.mock.calls[call][1]?.headers).get('Authorization');

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  sessionStorage.clear();
  signIn('reset');
  sessionStore.setState({ accessToken: null, guestToken: null });
});

describe('로그아웃', () => {
  it('쿠키와 액세스 토큰을 함께 보내 폐기를 요청한다', async () => {
    sessionStore.setState({ accessToken: 'a' });
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(logout()).resolves.toEqual({ remoteRevoked: true });
    expect(authOf(0)).toBe('Bearer a');
    expect(fetchMock.mock.calls[0][1]?.credentials).toBe('include');
  });

  it('쿠키가 만료돼 401이면 폐기 확인 실패로 알린다', async () => {
    sessionStore.setState({ accessToken: 'a' });
    fetchMock.mockResolvedValue(fail(401, 'AUTH_TOKEN_EXPIRED'));
    await expect(logout()).resolves.toEqual({ remoteRevoked: false });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('서버 장애면 폐기 완료로 알리지 않고 로컬은 지운다', async () => {
    sessionStore.setState({ accessToken: 'a' });
    fetchMock.mockResolvedValue(fail(503, 'COMMON_SERVICE_UNAVAILABLE'));
    await expect(logout()).resolves.toEqual({ remoteRevoked: false });
    expect(sessionStore.getState().accessToken).toBeNull();
  });
});

describe('세션이 바뀐 뒤 도착한 인증 작업', () => {
  it('로그아웃 뒤 끝난 refresh가 토큰을 되살리지 않고 요청도 재전송하지 않는다', async () => {
    sessionStore.setState({ accessToken: 'old' });
    const refresh = deferred<Response>();
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes(endpoints.tokenRefresh)) return refresh.promise;
      if (url.includes(endpoints.logout)) return new Response(null, { status: 204 });
      return fail(401, 'AUTH_TOKEN_EXPIRED');
    });
    const request = apiRequest('/x').catch((error) => error);
    await vi.waitFor(() => expect(calls(endpoints.tokenRefresh)).toHaveLength(1));
    await logout();
    refresh.resolve(ok({ accessToken: 'new', expiresAt: 'x' }));
    await expect(request).resolves.toMatchObject({ code: 'AUTH_TOKEN_EXPIRED' });
    expect(sessionStore.getState().accessToken).toBeNull();
    expect(calls('/x')).toHaveLength(1);
  });

  it('로그아웃 뒤 도착한 401은 refresh를 시작하지 않는다', async () => {
    sessionStore.setState({ accessToken: 'old' });
    const late = deferred<Response>();
    fetchMock.mockImplementation(async (input) => (String(input).includes('/x') ? late.promise : new Response(null, { status: 204 })));
    const request = apiRequest('/x').catch((error) => error);
    await logout();
    late.resolve(fail(401, 'AUTH_TOKEN_EXPIRED'));
    await request;
    expect(calls(endpoints.tokenRefresh)).toHaveLength(0);
  });

  it('A의 요청이 B의 토큰으로 재전송되지 않는다', async () => {
    sessionStore.setState({ accessToken: 'tokenA' });
    const late = deferred<Response>();
    fetchMock.mockImplementation(async (input) =>
      String(input).includes('/x') ? late.promise : ok({ accessToken: 'unused', expiresAt: 'x' }),
    );
    const request = apiRequest('/x', { method: 'POST', body: { owner: 'A' } }).catch((error) => error);
    signIn('tokenB');
    late.resolve(fail(401, 'AUTH_TOKEN_EXPIRED'));
    await request;
    expect(calls('/x')).toHaveLength(1);
    expect(sessionStore.getState().accessToken).toBe('tokenB');
  });

  it('진행 중 복원이 새 로그인을 덮어쓰지 않는다', async () => {
    const refresh = deferred<Response>();
    fetchMock.mockReturnValue(refresh.promise);
    const restoring = restoreSession().catch(() => false);
    signIn('fresh');
    refresh.resolve(ok({ accessToken: 'stale', expiresAt: 'x' }));
    await restoring;
    expect(sessionStore.getState().accessToken).toBe('fresh');
  });

  it('진행 중 복원의 401이 새 로그인을 지우지 않는다', async () => {
    const refresh = deferred<Response>();
    fetchMock.mockReturnValue(refresh.promise);
    const restoring = restoreSession();
    signIn('fresh');
    refresh.resolve(fail(401, 'AUTH_REFRESH_TOKEN_INVALID'));
    await restoring;
    expect(sessionStore.getState().accessToken).toBe('fresh');
  });

  it('진행 중 비회원 발급이 로그인 뒤 저장되지 않는다', async () => {
    const issuing = deferred<Response>();
    fetchMock.mockReturnValue(issuing.promise);
    const guest = ensureGuestToken().catch(() => null);
    signIn('member');
    issuing.resolve(ok({ accessToken: 'guest', expiresAt: 'x' }, 201));
    await guest;
    expect(sessionStore.getState().guestToken).toBeNull();
    expect(sessionStorage.getItem('ureka.guestToken')).toBeNull();
  });
});

describe('비회원 토큰 보존', () => {
  it('회원 전용 API의 AUTH_UNAUTHORIZED는 비회원 토큰을 지우지 않는다', async () => {
    sessionStore.setState({ guestToken: 'guest' });
    fetchMock.mockResolvedValue(fail(401, 'AUTH_UNAUTHORIZED'));
    await expect(apiRequest('/x')).rejects.toMatchObject({ code: 'AUTH_UNAUTHORIZED' });
    expect(sessionStore.getState().guestToken).toBe('guest');
  });

  it('옛 토큰의 늦은 401이 새 비회원 토큰을 지우지 않는다', async () => {
    sessionStore.setState({ guestToken: 'g1' });
    const late = deferred<Response>();
    fetchMock.mockReturnValue(late.promise);
    const request = apiRequest('/x').catch((error) => error);
    sessionStore.setState({ guestToken: 'g2' });
    late.resolve(fail(401, 'AUTH_TOKEN_EXPIRED'));
    await request;
    expect(sessionStore.getState().guestToken).toBe('g2');
  });

  it('비회원 토큰 동시 발급은 1회다', async () => {
    fetchMock.mockImplementation(async () => ok({ accessToken: 'guest', expiresAt: 'x' }, 201));
    await Promise.all([ensureGuestToken(), ensureGuestToken()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('refresh 실패 반복 방지', () => {
  it('실패한 refresh는 재시도 대상이 아니다', async () => {
    sessionStore.setState({ accessToken: 'old' });
    fetchMock.mockResolvedValueOnce(fail(401, 'AUTH_TOKEN_EXPIRED')).mockResolvedValueOnce(fail(503, 'COMMON_SERVICE_UNAVAILABLE'));
    const error = (await apiRequest('/x').catch((caught) => caught)) as ApiError;
    expect(classifyApiError(error)).not.toBe('retryable');
  });

  it('실패 직후에는 refresh를 다시 보내지 않는다', async () => {
    sessionStore.setState({ accessToken: 'old' });
    fetchMock.mockImplementation(async (input) =>
      String(input).includes(endpoints.tokenRefresh) ? fail(503, 'COMMON_SERVICE_UNAVAILABLE') : fail(401, 'AUTH_TOKEN_EXPIRED'),
    );
    await apiRequest('/a').catch(() => {});
    await apiRequest('/b').catch(() => {});
    expect(calls(endpoints.tokenRefresh)).toHaveLength(1);
  });

  it('500 refresh도 로그인 상태를 지우지 않는다', async () => {
    sessionStore.setState({ accessToken: 'old' });
    fetchMock.mockResolvedValueOnce(fail(401, 'AUTH_TOKEN_EXPIRED')).mockResolvedValueOnce(fail(500, 'INTERNAL_ERROR'));
    await apiRequest('/x').catch(() => {});
    expect(sessionStore.getState().accessToken).toBe('old');
  });

  it('이미 새 토큰이 있으면 늦은 401은 refresh 없이 재시도한다', async () => {
    sessionStore.setState({ accessToken: 'old' });
    const late = deferred<Response>();
    fetchMock.mockReturnValueOnce(late.promise).mockResolvedValueOnce(ok({ fine: true }));
    const request = apiRequest('/x');
    sessionStore.setState({ accessToken: 'newer' });
    late.resolve(fail(401, 'AUTH_TOKEN_EXPIRED'));
    await expect(request).resolves.toEqual({ fine: true });
    expect(calls(endpoints.tokenRefresh)).toHaveLength(0);
    expect(authOf(1)).toBe('Bearer newer');
  });

  it('refresh 실패로 로그아웃된 뒤 도착한 401은 refresh를 다시 보내지 않는다', async () => {
    sessionStore.setState({ accessToken: 'old' });
    const late = deferred<Response>();
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes(endpoints.tokenRefresh)) return fail(401, 'AUTH_REFRESH_TOKEN_INVALID');
      return url.includes('/late') ? late.promise : fail(401, 'AUTH_TOKEN_EXPIRED');
    });
    const lateRequest = apiRequest('/late').catch((error) => error);
    await apiRequest('/first').catch(() => {});
    late.resolve(fail(401, 'AUTH_TOKEN_EXPIRED'));
    await lateRequest;
    expect(calls(endpoints.tokenRefresh)).toHaveLength(1);
    expect(calls('/late')).toHaveLength(1);
  });

  it('옛 access의 AUTH_REFRESH_TOKEN_INVALID가 새 access를 지우지 않는다', async () => {
    sessionStore.setState({ accessToken: 'old' });
    const late = deferred<Response>();
    fetchMock.mockReturnValue(late.promise);
    const request = apiRequest('/x').catch((error) => error);
    sessionStore.setState({ accessToken: 'newer' });
    late.resolve(fail(401, 'AUTH_UNAUTHORIZED'));
    await request;
    expect(sessionStore.getState().accessToken).toBe('newer');
  });

  it('해석할 수 없는 401은 로그인 상태를 지우지 않는다', async () => {
    sessionStore.setState({ accessToken: 'a' });
    fetchMock.mockResolvedValue(new Response('<html>401</html>', { status: 401 }));
    await apiRequest('/x').catch(() => {});
    expect(sessionStore.getState().accessToken).toBe('a');
  });

  it('복원 중 503은 비로그인이 아니라 오류다', async () => {
    fetchMock.mockResolvedValue(fail(503, 'COMMON_SERVICE_UNAVAILABLE'));
    await expect(restoreSession()).rejects.toMatchObject({ code: 'SESSION_REFRESH_FAILED' });
  });

  it('accessToken 없는 2xx를 저장하지 않는다', async () => {
    fetchMock.mockResolvedValue(ok({}));
    await expect(restoreSession()).rejects.toBeInstanceOf(ApiError);
    expect(sessionStore.getState().accessToken).toBeNull();
  });
});

describe('탭 간 refresh', () => {
  it('Web Locks 대기 중 다른 탭이 갱신했으면 refresh를 보내지 않는다', async () => {
    sessionStore.setState({ accessToken: 'old' });
    vi.stubGlobal('navigator', {
      locks: {
        request: async (_name: string, _options: unknown, callback: () => Promise<unknown>) => {
          sessionStore.setState({ accessToken: 'from-other-tab' });
          return callback();
        },
      },
    });
    fetchMock.mockResolvedValueOnce(fail(401, 'AUTH_TOKEN_EXPIRED')).mockResolvedValueOnce(ok({ fine: true }));
    await expect(apiRequest('/x')).resolves.toEqual({ fine: true });
    expect(calls(endpoints.tokenRefresh)).toHaveLength(0);
    vi.unstubAllGlobals();
  });
});

describe('취소', () => {
  it('본문을 읽다 취소되면 INVALID_RESPONSE가 아니라 취소다', async () => {
    const controller = new AbortController();
    const body = new ReadableStream({
      start(stream) {
        controller.signal.addEventListener('abort', () => stream.error(new DOMException('aborted', 'AbortError')));
      },
    });
    fetchMock.mockResolvedValue(new Response(body, { status: 200 }));
    const request = apiRequest('/x', { signal: controller.signal }).catch((error) => error);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    controller.abort();
    await expect(request).resolves.toMatchObject({ name: 'AbortError' });
  });

  it('임의 사유로 취소해도 NETWORK_ERROR로 바뀌지 않고 재전송하지 않는다', async () => {
    const controller = new AbortController();
    const reason = new Error('timeout');
    controller.abort(reason);
    fetchMock.mockRejectedValue(reason);
    await expect(sendChatMessage({ personaId: 'p', text: 't', idempotencyKey: 'k', signal: controller.signal })).rejects.toBe(reason);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('스트림 읽기 중 취소는 복구하지 않는다', async () => {
    const controller = new AbortController();
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(stream) {
        stream.enqueue(encoder.encode(accepted));
        controller.signal.addEventListener('abort', () => stream.error(controller.signal.reason));
      },
    });
    fetchMock.mockResolvedValue(new Response(body, { headers: { 'Content-Type': 'text/event-stream' } }));
    const sending = sendChatMessage({
      personaId: 'p',
      text: 't',
      idempotencyKey: 'k',
      signal: controller.signal,
      onEvent: () => controller.abort(),
    }).catch((error) => error);
    await expect(sending).resolves.toMatchObject({ name: 'AbortError' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('POST와 복구 조회 모두 signal을 넘긴다', async () => {
    const controller = new AbortController();
    fetchMock.mockImplementation(async (input) =>
      String(input).includes('/personas/')
        ? sse([accepted])
        : ok({ chatRequest: { chatRequestId: 'c', status: 'FAILED', error: { code: 'X', message: 'm' } } }),
    );
    await sendChatMessage({ personaId: 'p', text: 't', idempotencyKey: 'k', signal: controller.signal, recoveryIntervalMs: 0 });
    expect(fetchMock.mock.calls[0][1]?.signal).toBe(controller.signal);
    expect(fetchMock.mock.calls[1][1]?.signal).toBe(controller.signal);
  });

  it('복구 대기 중 취소하면 멈추고 리스너를 남기지 않는다', async () => {
    const controller = new AbortController();
    const remove = vi.spyOn(controller.signal, 'removeEventListener');
    fetchMock.mockImplementation(async (input) =>
      String(input).includes('/personas/') ? sse([accepted]) : ok({ chatRequest: { chatRequestId: 'c', status: 'PROCESSING' } }),
    );
    const sending = sendChatMessage({
      personaId: 'p',
      text: 't',
      idempotencyKey: 'k',
      signal: controller.signal,
      recoveryIntervalMs: 5,
      recoveryAttempts: 100000,
    }).catch((error) => error);
    await vi.waitFor(() => expect(remove).toHaveBeenCalled());
    controller.abort();
    await expect(sending).resolves.toMatchObject({ name: 'AbortError' });
  });
});

describe('복구 판정', () => {
  const failed = () => ok({ chatRequest: { chatRequestId: 'c', status: 'FAILED', error: { code: 'X', message: 'm' } } });

  it('조회 500 한 번으로 복구를 포기하지 않는다', async () => {
    fetchMock
      .mockResolvedValueOnce(sse([accepted]))
      .mockResolvedValueOnce(fail(500, 'INTERNAL_ERROR'))
      .mockResolvedValueOnce(failed());
    await expect(sendChatMessage({ personaId: 'p', text: 't', idempotencyKey: 'k', recoveryIntervalMs: 0 })).resolves.toMatchObject({
      status: 'failed',
    });
  });

  it('조회가 끝까지 실패하면 예외가 아니라 unknown이다', async () => {
    fetchMock.mockImplementation(async (input) => (String(input).includes('/personas/') ? sse([accepted]) : fail(500, 'INTERNAL_ERROR')));
    await expect(
      sendChatMessage({ personaId: 'p', text: 't', idempotencyKey: 'k', recoveryIntervalMs: 0, recoveryAttempts: 2 }),
    ).resolves.toEqual({ status: 'unknown', chatRequestId: 'chatreq_1' });
  });

  it('요청이 삭제돼 404면 그대로 알린다', async () => {
    fetchMock.mockResolvedValueOnce(sse([accepted])).mockResolvedValueOnce(fail(404, 'COMMON_NOT_FOUND'));
    await expect(sendChatMessage({ personaId: 'p', text: 't', idempotencyKey: 'k', recoveryIntervalMs: 0 })).rejects.toMatchObject({
      code: 'COMMON_NOT_FOUND',
    });
  });

  it('조회 사이에 간격을 둔다', async () => {
    fetchMock.mockImplementation(async (input) =>
      String(input).includes('/personas/') ? sse([accepted]) : ok({ chatRequest: { chatRequestId: 'c', status: 'PROCESSING' } }),
    );
    const started = performance.now();
    await sendChatMessage({ personaId: 'p', text: 't', idempotencyKey: 'k', recoveryIntervalMs: 20, recoveryAttempts: 3 });
    expect(performance.now() - started).toBeGreaterThanOrEqual(35);
  });

  it('완료 키 응답이 처리 중이면 복구로 넘어간다', async () => {
    fetchMock.mockResolvedValueOnce(ok({ chatRequest: { chatRequestId: 'c', status: 'PROCESSING' } })).mockResolvedValueOnce(failed());
    await expect(sendChatMessage({ personaId: 'p', text: 't', idempotencyKey: 'k', recoveryIntervalMs: 0 })).resolves.toMatchObject({
      status: 'failed',
    });
  });

  it('알 수 없는 상태는 성공으로 보지 않는다', async () => {
    fetchMock.mockResolvedValue(ok({ chatRequest: { chatRequestId: 'c', status: 'FAILED', error: null } }));
    await expect(sendChatMessage({ personaId: 'p', text: 't', idempotencyKey: 'k' })).resolves.toEqual({
      status: 'unknown',
      chatRequestId: 'c',
    });
  });

  it('첫 전송의 진행 중 409는 다른 요청일 수 있어 복구하지 않는다', async () => {
    fetchMock.mockResolvedValue(fail(409, 'CHAT_REQUEST_IN_PROGRESS', [{ field: 'chatRequestId', reason: 'other' }]));
    await expect(sendChatMessage({ personaId: 'p', text: 't', idempotencyKey: 'k' })).rejects.toMatchObject({
      code: 'CHAT_REQUEST_IN_PROGRESS',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('chatRequest 없는 2xx는 ApiError다', async () => {
    fetchMock.mockResolvedValue(ok({}));
    await expect(sendChatMessage({ personaId: 'p', text: 't', idempotencyKey: 'k' })).rejects.toBeInstanceOf(ApiError);
  });

  it('onEvent 예외는 끊김으로 숨기지 않는다', async () => {
    const bug = new Error('bug');
    fetchMock.mockResolvedValue(sse([accepted, done]));
    await expect(
      sendChatMessage({
        personaId: 'p',
        text: 't',
        idempotencyKey: 'k',
        onEvent: () => {
          throw bug;
        },
      }),
    ).rejects.toBe(bug);
  });

  it('모르는 이벤트는 건너뛴다', async () => {
    fetchMock.mockResolvedValue(sse([accepted, 'event: mystery\ndata: {broken\n\n', done]));
    await expect(sendChatMessage({ personaId: 'p', text: 't', idempotencyKey: 'k' })).resolves.toMatchObject({ status: 'completed' });
  });
});

describe('SSE 경계', () => {
  async function collect(response: Response) {
    const frames = [];
    for await (const item of parseSseStream(response.body as ReadableStream<Uint8Array>)) frames.push(item);
    return frames;
  }

  it('event 줄의 CRLF가 청크에서 잘려도 이벤트 이름을 지킨다', async () => {
    await expect(collect(sse(['event: done\r', '\ndata: 1\r\n\r\n']))).resolves.toEqual([{ event: 'done', id: undefined, data: '1' }]);
  });

  it('빈 data 한 줄은 프레임을 만들지 않는다', async () => {
    await expect(collect(sse(['event: delta\ndata:\n\n']))).resolves.toEqual([]);
  });

  it('소비를 중단하면 스트림을 취소한다', async () => {
    const cancel = vi.fn();
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(frame('delta', {}) + frame('delta', {})));
      },
      cancel,
    });
    for await (const item of parseSseStream(body)) {
      expect(item).toBeDefined();
      break;
    }
    expect(cancel).toHaveBeenCalled();
  });
});
