import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { sendChatMessage, type ChatStreamEvent } from '@/app/api/chat';
import { apiRequest } from '@/app/api/client';
import { ensureGuestToken, restoreSession, sessionStore, signIn } from '@/app/api/session';
import { handlers, mockChatScript, mockRefreshRejected } from '@/mocks/handlers';

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
beforeEach(() => {
  sessionStorage.clear();
  signIn('reset');
  sessionStore.setState({ accessToken: null, guestToken: null });
});

describe('MSW 가짜 API', () => {
  it('비회원 토큰을 발급한다', async () => {
    await expect(ensureGuestToken()).resolves.toBe('mock-guest-token');
  });

  it('만료된 토큰을 갱신하고 재시도한다', async () => {
    sessionStore.setState({ accessToken: 'mock-expired-token' });
    await expect(apiRequest('/api/auth/v1/users/me')).resolves.toMatchObject({ user: { nickname: '규' } });
    expect(sessionStore.getState().accessToken).toBe('mock-access-token');
  });

  it('토큰이 없으면 회원 API가 거절한다', async () => {
    await expect(apiRequest('/api/auth/v1/users/me')).rejects.toMatchObject({ code: 'AUTH_UNAUTHORIZED' });
  });

  it('비회원 토큰은 회원 API에서 권한 없음이고 토큰은 유지된다', async () => {
    sessionStore.setState({ guestToken: 'mock-guest-token' });
    await expect(apiRequest('/api/auth/v1/users/me')).rejects.toMatchObject({ code: 'AUTH_FORBIDDEN' });
    expect(sessionStore.getState().guestToken).toBe('mock-guest-token');
  });

  it('refresh 쿠키가 없으면 복원하지 못한다', async () => {
    server.use(mockRefreshRejected);
    await expect(restoreSession()).resolves.toBe(false);
    expect(sessionStore.getState().accessToken).toBeNull();
  });

  it('SSE 답변을 실제 스트림으로 흘려보낸다', async () => {
    const events: ChatStreamEvent[] = [];
    const outcome = await sendChatMessage({ personaId: 'p1', text: '영화', idempotencyKey: 'k1', onEvent: (event) => events.push(event) });
    expect(events.map((event) => event.event)).toEqual(['accepted', 'delta', 'delta', 'result', 'done']);
    expect(outcome).toEqual({ status: 'completed', assistantMessageId: 'mock-msg-assistant' });
  });

  it('스트림 시작 전 한도 초과를 재현한다', async () => {
    server.use(mockChatScript('limit'));
    await expect(sendChatMessage({ personaId: 'p1', text: '영화', idempotencyKey: 'k2' })).rejects.toMatchObject({
      code: 'CHAT_DAILY_LIMIT_EXCEEDED',
    });
  });

  it('접수 후 AI 실패를 재현한다', async () => {
    server.use(mockChatScript('ai-timeout'));
    await expect(sendChatMessage({ personaId: 'p1', text: '영화', idempotencyKey: 'k3' })).resolves.toMatchObject({
      status: 'failed',
      code: 'AI_TIMEOUT',
    });
  });

  it('핸들러 없는 요청은 조용히 통과하지 않는다', async () => {
    await expect(apiRequest('/teapot')).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});
