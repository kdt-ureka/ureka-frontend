import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, classifyApiError } from '@/app/api/ApiError';
import { apiRequest } from '@/app/api/client';
import { ensureGuestToken, logout, restoreSession, sessionStore, signIn } from '@/app/api/session';
import { parseSseStream } from '@/app/api/sse';
import { sendChatMessage, type ChatStreamEvent } from '@/app/api/chat';
import { createQueryClient } from '@/app/api/queryClient';
import { endpoints } from '@/app/api/contract';
import { visitorRequest } from '@/app/api/visitorRequest';
import { accepted, done, fail, frame, ok, sse } from './http-helpers';

const fetchMock = vi.fn<typeof fetch>();
const authHeader = (call: number) => new Headers(fetchMock.mock.calls[call][1]?.headers).get('Authorization');

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  sessionStorage.clear();
  signIn('reset');
  sessionStore.setState({ accessToken: null, guestToken: null });
});

describe('apiRequest 응답 처리', () => {
  it('성공 봉투에서 data만 돌려준다', async () => {
    fetchMock.mockResolvedValue(ok({ contentId: 'cnt_1' }));
    await expect(apiRequest('/x')).resolves.toEqual({ contentId: 'cnt_1' });
  });

  it('204는 undefined다', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(apiRequest('/x')).resolves.toBeUndefined();
  });

  it('body를 JSON으로 보낸다', async () => {
    fetchMock.mockResolvedValue(ok({}));
    await apiRequest('/x', { method: 'POST', body: { a: 1 } });
    const init = fetchMock.mock.calls[0][1];
    expect(init?.body).toBe('{"a":1}');
    expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json');
  });

  it('실패 봉투를 ApiError로 바꾼다', async () => {
    fetchMock.mockResolvedValue(fail(400, 'COMMON_INVALID_INPUT', [{ field: 'genreIds', reason: 'MIN_ITEMS' }]));
    const error = await apiRequest('/x').catch((caught) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      code: 'COMMON_INVALID_INPUT',
      requestId: 'req_2',
      details: [{ field: 'genreIds', reason: 'MIN_ITEMS' }],
    });
  });

  it('프록시 HTML 오류도 ApiError다', async () => {
    fetchMock.mockResolvedValue(new Response('<html>502</html>', { status: 502, headers: { 'Content-Type': 'text/html' } }));
    await expect(apiRequest('/x')).rejects.toMatchObject({ status: 502, code: 'INVALID_RESPONSE' });
  });

  it('2xx인데 봉투가 깨졌으면 성공으로 넘기지 않는다', async () => {
    fetchMock.mockResolvedValue(new Response('not json', { status: 200 }));
    await expect(apiRequest('/x')).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });

  it('네트워크 실패는 NETWORK_ERROR다', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(apiRequest('/x')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });

  it('취소는 AbortError 그대로 던진다', async () => {
    fetchMock.mockRejectedValue(new DOMException('aborted', 'AbortError'));
    await expect(apiRequest('/x')).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('오류 분류', () => {
  it.each([
    [401, 'AUTH_TOKEN_EXPIRED', 'auth'],
    [403, 'AUTH_FORBIDDEN', 'forbidden'],
    [403, 'FEATURE_DISABLED', 'forbidden'],
    [404, 'COMMON_NOT_FOUND', 'not-found'],
    [400, 'COMMON_INVALID_INPUT', 'validation'],
    [409, 'AUTH_DUPLICATED_VALUE', 'conflict'],
    [429, 'CHAT_DAILY_LIMIT_EXCEEDED', 'quota'],
    [429, 'RATE_LIMITED', 'retryable'],
    [503, 'COMMON_SERVICE_UNAVAILABLE', 'retryable'],
    [504, 'AI_TIMEOUT', 'retryable'],
    [0, 'NETWORK_ERROR', 'retryable'],
    [500, 'INTERNAL_ERROR', 'unknown'],
  ])('%i %s는 %s다', (status, code, expected) => {
    expect(classifyApiError(new ApiError({ status, code, message: 'm' }))).toBe(expected);
  });
});

describe('인증 세션', () => {
  it('회원 토큰을 비회원 토큰보다 우선 첨부한다', async () => {
    sessionStore.setState({ accessToken: 'access', guestToken: 'guest' });
    fetchMock.mockResolvedValue(ok({}));
    await apiRequest('/x');
    expect(authHeader(0)).toBe('Bearer access');
  });

  it('토큰이 없으면 Authorization을 보내지 않는다', async () => {
    fetchMock.mockResolvedValue(ok({}));
    await apiRequest('/x');
    expect(authHeader(0)).toBeNull();
  });

  it('AUTH_TOKEN_EXPIRED면 갱신 후 같은 요청을 1회 재시도한다', async () => {
    sessionStore.setState({ accessToken: 'old' });
    fetchMock
      .mockResolvedValueOnce(fail(401, 'AUTH_TOKEN_EXPIRED'))
      .mockResolvedValueOnce(ok({ accessToken: 'new', expiresAt: 'x' }))
      .mockResolvedValueOnce(ok({ value: 1 }));
    await expect(apiRequest('/x')).resolves.toEqual({ value: 1 });
    expect(authHeader(2)).toBe('Bearer new');
    expect(fetchMock.mock.calls[1][0]).toContain(endpoints.tokenRefresh);
    expect(fetchMock.mock.calls[1][1]?.credentials).toBe('include');
    expect(authHeader(1)).toBeNull();
  });

  it('재시도도 401이면 더 반복하지 않는다', async () => {
    sessionStore.setState({ accessToken: 'old' });
    fetchMock
      .mockResolvedValueOnce(fail(401, 'AUTH_TOKEN_EXPIRED'))
      .mockResolvedValueOnce(ok({ accessToken: 'new', expiresAt: 'x' }))
      .mockResolvedValueOnce(fail(401, 'AUTH_TOKEN_EXPIRED'));
    await expect(apiRequest('/x')).rejects.toMatchObject({ code: 'AUTH_TOKEN_EXPIRED' });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('AUTH_REFRESH_TOKEN_INVALID는 갱신하지 않고 로그인 상태를 지운다', async () => {
    sessionStore.setState({ accessToken: 'old' });
    fetchMock.mockResolvedValue(fail(401, 'AUTH_UNAUTHORIZED'));
    await expect(apiRequest('/x')).rejects.toMatchObject({ code: 'AUTH_UNAUTHORIZED' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sessionStore.getState().accessToken).toBeNull();
  });

  it('동시에 만료돼도 refresh는 1회만 나간다', async () => {
    sessionStore.setState({ accessToken: 'old' });
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes(endpoints.tokenRefresh)) return ok({ accessToken: 'new', expiresAt: 'x' });
      return new Headers(init?.headers).get('Authorization') === 'Bearer new' ? ok({}) : fail(401, 'AUTH_TOKEN_EXPIRED');
    });
    await Promise.all([apiRequest('/a'), apiRequest('/b'), apiRequest('/c')]);
    const refreshes = fetchMock.mock.calls.filter(([input]) => String(input).includes(endpoints.tokenRefresh));
    expect(refreshes).toHaveLength(1);
  });

  it('refresh가 401이면 회원 토큰을 지우고 실패한다', async () => {
    sessionStore.setState({ accessToken: 'old' });
    fetchMock.mockResolvedValueOnce(fail(401, 'AUTH_TOKEN_EXPIRED')).mockResolvedValueOnce(fail(401, 'AUTH_REFRESH_TOKEN_INVALID'));
    await expect(apiRequest('/x')).rejects.toMatchObject({ code: 'AUTH_REFRESH_TOKEN_INVALID' });
    expect(sessionStore.getState().accessToken).toBeNull();
  });

  it('refresh가 503이면 로그인 상태를 유지한다', async () => {
    sessionStore.setState({ accessToken: 'old' });
    fetchMock.mockResolvedValueOnce(fail(401, 'AUTH_TOKEN_EXPIRED')).mockResolvedValueOnce(fail(503, 'COMMON_SERVICE_UNAVAILABLE'));
    await expect(apiRequest('/x')).rejects.toMatchObject({ code: 'SESSION_REFRESH_FAILED' });
    expect(sessionStore.getState().accessToken).toBe('old');
  });

  it('비회원 토큰 만료는 refresh 없이 토큰만 지운다', async () => {
    sessionStore.setState({ guestToken: 'guest' });
    fetchMock.mockResolvedValue(fail(401, 'AUTH_TOKEN_EXPIRED'));
    await expect(apiRequest('/x')).rejects.toMatchObject({ code: 'AUTH_TOKEN_EXPIRED' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sessionStore.getState().guestToken).toBeNull();
  });

  it('비회원 토큰이 폐기되면 새 토큰을 받아 방문자 요청을 한 번 재시도한다', async () => {
    sessionStore.setState({ guestToken: 'stale-guest' });
    fetchMock
      .mockResolvedValueOnce(fail(401, 'AUTH_UNAUTHORIZED'))
      .mockResolvedValueOnce(ok({ accessToken: 'fresh-guest', expiresAt: 'x' }, 201))
      .mockResolvedValueOnce(ok({ value: 1 }));

    await expect(visitorRequest<{ value: number }>('/api/chat/v1/conversations')).resolves.toEqual({ value: 1 });
    expect(authHeader(0)).toBe('Bearer stale-guest');
    expect(fetchMock.mock.calls[1][0]).toContain(endpoints.guestTokens);
    expect(authHeader(2)).toBe('Bearer fresh-guest');
    expect(sessionStore.getState().guestToken).toBe('fresh-guest');
  });

  it('비회원 토큰은 sessionStorage에 남고 재사용한다', async () => {
    fetchMock.mockResolvedValue(ok({ accessToken: 'guest', expiresAt: 'x' }, 201));
    await expect(ensureGuestToken()).resolves.toBe('guest');
    await expect(ensureGuestToken()).resolves.toBe('guest');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem('ureka.guestToken')).toBe('guest');
  });

  it('sessionStorage가 막혀 있어도 토큰 발급은 성공한다', async () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('denied');
    });
    fetchMock.mockResolvedValue(ok({ accessToken: 'guest', expiresAt: 'x' }, 201));
    await expect(ensureGuestToken()).resolves.toBe('guest');
    spy.mockRestore();
  });

  it('로그인하면 비회원 토큰을 지운다', () => {
    sessionStore.setState({ guestToken: 'guest' });
    sessionStorage.setItem('ureka.guestToken', 'guest');
    signIn('access');
    expect(sessionStore.getState()).toMatchObject({ accessToken: 'access', guestToken: null });
    expect(sessionStorage.getItem('ureka.guestToken')).toBeNull();
  });

  it('로그아웃은 서버 실패에도 로컬 토큰을 지운다', async () => {
    sessionStore.setState({ accessToken: 'access' });
    fetchMock.mockRejectedValue(new TypeError('network'));
    await logout();
    expect(sessionStore.getState().accessToken).toBeNull();
    expect(fetchMock.mock.calls[0][1]?.credentials).toBe('include');
  });

  it('새로고침 복원은 쿠키로 access를 받는다', async () => {
    fetchMock.mockResolvedValue(ok({ accessToken: 'restored', expiresAt: 'x' }));
    await expect(restoreSession()).resolves.toBe(true);
    expect(sessionStore.getState().accessToken).toBe('restored');
  });

  it('쿠키가 없으면 복원 실패가 오류로 번지지 않고 비회원 토큰은 남는다', async () => {
    sessionStore.setState({ guestToken: 'guest' });
    fetchMock.mockResolvedValue(fail(401, 'AUTH_REFRESH_TOKEN_INVALID'));
    await expect(restoreSession()).resolves.toBe(false);
    expect(sessionStore.getState().guestToken).toBe('guest');
  });
});

async function collect(response: Response) {
  const frames = [];
  for await (const item of parseSseStream(response.body as ReadableStream<Uint8Array>)) frames.push(item);
  return frames;
}

describe('SSE 파서', () => {
  it('프레임을 event, id, data로 나눈다', async () => {
    await expect(collect(sse(['event: delta\nid: a:2\ndata: {"text":"안녕"}\n\n']))).resolves.toEqual([
      { event: 'delta', id: 'a:2', data: '{"text":"안녕"}' },
    ]);
  });

  it('청크가 프레임 중간에서 잘려도 합친다', async () => {
    await expect(collect(sse(['event: de', 'lta\nda', 'ta: 1\n', '\n']))).resolves.toEqual([{ event: 'delta', id: undefined, data: '1' }]);
  });

  it('한글 바이트가 청크 경계에서 잘려도 깨지지 않는다', async () => {
    const bytes = new TextEncoder().encode('event: delta\ndata: 안녕\n\n');
    const middle = bytes.indexOf(0xec) + 1;
    const frames = await collect(sse([bytes.slice(0, middle), bytes.slice(middle)]));
    expect(frames[0].data).toBe('안녕');
  });

  it('CRLF 줄바꿈도 읽는다', async () => {
    await expect(collect(sse(['event: done\r\ndata: 1\r\n\r\n']))).resolves.toEqual([{ event: 'done', id: undefined, data: '1' }]);
  });

  it('CRLF가 청크 경계에서 잘려도 빈 줄을 놓치지 않는다', async () => {
    await expect(collect(sse(['event: done\r\ndata: 1\r\n\r', '\n']))).resolves.toEqual([{ event: 'done', id: undefined, data: '1' }]);
  });

  it('heartbeat 주석은 프레임이 아니다', async () => {
    await expect(collect(sse([': ping\n\n', 'event: done\ndata: 1\n\n']))).resolves.toHaveLength(1);
  });

  it('여러 줄 data는 줄바꿈으로 잇는다', async () => {
    const frames = await collect(sse(['event: delta\ndata: a\ndata: b\n\n']));
    expect(frames[0].data).toBe('a\nb');
  });

  it('빈 줄 없이 끝난 미완성 프레임은 버린다', async () => {
    await expect(collect(sse(['event: done\ndata: 1\n']))).resolves.toEqual([]);
  });
});

describe('sendChatMessage', () => {
  const base = { personaId: 'p1', text: '영화 추천', idempotencyKey: 'key-1', recoveryIntervalMs: 0 };
  const chatRequest = (status: string, extra: object = {}) => ({
    chatRequestId: 'chatreq_1',
    status,
    quotaCharged: true,
    error: null,
    ...extra,
  });

  it('이벤트를 순서대로 넘기고 done이면 완료한다', async () => {
    const events: ChatStreamEvent[] = [];
    fetchMock.mockResolvedValue(sse([accepted, frame('delta', { chatRequestId: 'chatreq_1', text: '안녕' }), done]));
    const outcome = await sendChatMessage({ ...base, onEvent: (event) => events.push(event) });
    expect(events.map((event) => event.event)).toEqual(['accepted', 'delta', 'done']);
    expect(outcome).toEqual({ status: 'completed', assistantMessageId: 'msg_2' });
  });

  it('요청에 Idempotency-Key와 Accept를 싣는다', async () => {
    fetchMock.mockResolvedValue(sse([accepted, done]));
    await sendChatMessage(base);
    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.get('Idempotency-Key')).toBe('key-1');
    expect(headers.get('Accept')).toBe('text/event-stream');
    expect(fetchMock.mock.calls[0][0]).toContain('/personas/p1/chat-requests');
  });

  it('error 이벤트는 실패로 끝낸다', async () => {
    fetchMock.mockResolvedValue(
      sse([accepted, frame('error', { chatRequestId: 'chatreq_1', code: 'AI_TIMEOUT', message: 'm', quotaCharged: true })]),
    );
    await expect(sendChatMessage(base)).resolves.toEqual({ status: 'failed', code: 'AI_TIMEOUT', message: 'm', quotaCharged: true });
  });

  it('스트림 시작 전 JSON 오류는 ApiError다', async () => {
    fetchMock.mockResolvedValue(fail(429, 'CHAT_DAILY_LIMIT_EXCEEDED'));
    await expect(sendChatMessage(base)).rejects.toMatchObject({ code: 'CHAT_DAILY_LIMIT_EXCEEDED' });
  });

  it('완료된 키의 JSON 응답은 메시지 목록을 다시 읽게 한다', async () => {
    fetchMock.mockResolvedValue(ok({ chatRequest: { chatRequestId: 'chatreq_1', status: 'COMPLETED' } }));
    await expect(sendChatMessage(base)).resolves.toEqual({ status: 'finished', chatRequestId: 'chatreq_1' });
  });

  it('accepted 뒤 끊기면 재전송 없이 상태를 조회한다', async () => {
    fetchMock
      .mockResolvedValueOnce(sse([accepted, frame('delta', { chatRequestId: 'chatreq_1', text: '전체' })], { failAfter: true }))
      .mockResolvedValueOnce(ok({ chatRequest: chatRequest('COMPLETED') }));
    await expect(sendChatMessage(base)).resolves.toEqual({ status: 'finished', chatRequestId: 'chatreq_1' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][0]).toContain('/chat-requests/chatreq_1');
    expect(fetchMock.mock.calls[1][1]?.method).toBe('GET');
  });

  it('done 없이 스트림이 끝나면 완료로 보지 않는다', async () => {
    fetchMock
      .mockResolvedValueOnce(sse([accepted]))
      .mockResolvedValueOnce(ok({ chatRequest: chatRequest('FAILED', { error: { code: 'AI_TIMEOUT', message: 'm' } }) }));
    await expect(sendChatMessage(base)).resolves.toMatchObject({ status: 'failed', code: 'AI_TIMEOUT', message: 'm' });
  });

  it('깨진 이벤트 JSON도 끊김으로 보고 복구한다', async () => {
    fetchMock
      .mockResolvedValueOnce(sse([accepted, 'event: delta\ndata: {broken\n\n']))
      .mockResolvedValueOnce(ok({ chatRequest: chatRequest('FAILED', { error: { code: 'X', message: 'm' } }) }));
    await expect(sendChatMessage(base)).resolves.toMatchObject({ status: 'failed' });
  });

  it('처리 중이면 다시 조회하고, 횟수를 넘기면 unknown이다', async () => {
    fetchMock.mockImplementation(async (input) =>
      String(input).includes('/personas/') ? sse([accepted]) : ok({ chatRequest: chatRequest('PROCESSING') }),
    );
    await expect(sendChatMessage({ ...base, recoveryAttempts: 3 })).resolves.toEqual({ status: 'unknown', chatRequestId: 'chatreq_1' });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('복구 조회의 일시적 네트워크 실패는 다음 시도로 넘어간다', async () => {
    fetchMock
      .mockResolvedValueOnce(sse([accepted]))
      .mockRejectedValueOnce(new TypeError('network'))
      .mockResolvedValueOnce(ok({ chatRequest: chatRequest('FAILED', { error: { code: 'X', message: 'm' } }) }));
    await expect(sendChatMessage(base)).resolves.toMatchObject({ status: 'failed' });
  });

  it('accepted 전에 끊기면 같은 키로 1회 재전송한다', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('network')).mockResolvedValueOnce(sse([accepted, done]));
    await expect(sendChatMessage(base)).resolves.toMatchObject({ status: 'completed' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(new Headers(fetchMock.mock.calls[1][1]?.headers).get('Idempotency-Key')).toBe('key-1');
  });

  it('재전송도 실패하면 NETWORK_ERROR다', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));
    await expect(sendChatMessage(base)).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('재전송에서 받은 진행 중 409는 details의 요청으로 복구한다', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('network'))
      .mockResolvedValueOnce(fail(409, 'CHAT_REQUEST_IN_PROGRESS', [{ field: 'chatRequestId', reason: 'chatreq_9' }]))
      .mockResolvedValueOnce(ok({ chatRequest: chatRequest('FAILED', { error: { code: 'X', message: 'm' } }) }));
    await sendChatMessage(base);
    expect(fetchMock.mock.calls[2][0]).toContain('/chat-requests/chatreq_9');
  });

  it('chatRequestId가 없는 409는 그대로 오류다', async () => {
    fetchMock.mockResolvedValue(fail(409, 'CHAT_REQUEST_IN_PROGRESS'));
    await expect(sendChatMessage(base)).rejects.toMatchObject({ code: 'CHAT_REQUEST_IN_PROGRESS' });
  });

  it('사용자가 취소하면 재전송도 복구도 하지 않는다', async () => {
    fetchMock.mockRejectedValue(new DOMException('aborted', 'AbortError'));
    await expect(sendChatMessage(base)).rejects.toMatchObject({ name: 'AbortError' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('Query 기본 정책', () => {
  const retry = createQueryClient().getDefaultOptions().queries?.retry as (count: number, error: unknown) => boolean;

  it('일시적 오류만 2회까지 재시도한다', () => {
    const transient = new ApiError({ status: 503, code: 'COMMON_SERVICE_UNAVAILABLE', message: 'm' });
    expect(retry(0, transient)).toBe(true);
    expect(retry(1, transient)).toBe(true);
    expect(retry(2, transient)).toBe(false);
  });

  it('4xx는 재시도하지 않는다', () => {
    expect(retry(0, new ApiError({ status: 404, code: 'COMMON_NOT_FOUND', message: 'm' }))).toBe(false);
  });

  it('mutation은 자동 재시도하지 않는다', () => {
    expect(createQueryClient().getDefaultOptions().mutations?.retry).toBe(false);
  });
});
