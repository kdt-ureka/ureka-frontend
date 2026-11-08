import { http, HttpResponse, type HttpHandler } from 'msw';
import { endpoints, type ChatStreamEvent } from '@/app/api/contract';

// ureka_API명세서_v1.0 기준의 가짜 응답. 백엔드가 나오면 이 파일이 아니라 실제 서버로 검증한다.
export const mockTokens = { accessToken: 'mock-access-token', expiresAt: '2026-11-04T00:15:00+09:00' };

export const apiUrl = (path: string) => `*${path}`;

const meta = { requestId: 'mock-request' };
export const ok = (data: unknown, status = 200) => HttpResponse.json({ data, meta }, { status });
export const fail = (status: number, code: string, details: unknown[] = []) =>
  HttpResponse.json({ error: { code, message: '가짜 오류 응답입니다.', details }, meta }, { status });

const quota = { limit: 30, used: 1, remaining: 29, resetsAt: '2026-11-05T00:00:00+09:00' };
const chatRequestId = 'mock-chat-request';

const accepted: ChatStreamEvent = {
  event: 'accepted',
  data: {
    requestId: 'mock-request',
    chatRequestId,
    conversationId: 'mock-conversation',
    userMessageId: 'mock-msg-user',
    quota,
    quotaCharged: true,
  },
};

const scripts: Record<'success' | 'ai-timeout', ChatStreamEvent[]> = {
  success: [
    accepted,
    { event: 'delta', data: { chatRequestId, text: '이런 작품은 ' } },
    { event: 'delta', data: { chatRequestId, text: '어떠세요?' } },
    {
      event: 'result',
      data: {
        chatRequestId,
        recommendation: {
          recommendationId: 'mock-rec',
          personaId: 'mock-persona',
          items: [],
          shortage: true,
          aiGenerated: true,
          createdAt: '2026-11-04T00:00:00+09:00',
        },
      },
    },
    { event: 'done', data: { chatRequestId, assistantMessageId: 'mock-msg-assistant', quotaCharged: true } },
  ],
  'ai-timeout': [
    accepted,
    { event: 'error', data: { chatRequestId, code: 'AI_TIMEOUT', message: '답변을 받지 못했습니다.', quotaCharged: true } },
  ],
};

function streamEvents(events: ChatStreamEvent[]) {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      events.forEach(({ event, data }, index) =>
        controller.enqueue(encoder.encode(`event: ${event}\nid: ${chatRequestId}:${index + 1}\ndata: ${JSON.stringify(data)}\n\n`)),
      );
      controller.close();
    },
  });
  return new HttpResponse(body, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' } });
}

/** 채팅 응답 시나리오를 고른다. 테스트에서 server.use(mockChatScript('limit'))처럼 쓴다 */
export function mockChatScript(script: keyof typeof scripts | 'limit'): HttpHandler {
  return http.post(apiUrl('/api/chat/v1/personas/:personaId/chat-requests'), () => {
    if (script === 'limit') return fail(429, 'CHAT_DAILY_LIMIT_EXCEEDED');
    return streamEvents(scripts[script]);
  });
}

/** refresh 쿠키가 없거나 만료된 상황. 테스트에서 server.use(mockRefreshRejected)로 덮어쓴다 */
export const mockRefreshRejected = http.post(apiUrl(endpoints.tokenRefresh), () => fail(401, 'AUTH_REFRESH_TOKEN_INVALID'));

export const handlers: HttpHandler[] = [
  http.post(apiUrl(endpoints.guestTokens), () => ok({ accessToken: 'mock-guest-token', expiresAt: '2026-11-11T00:00:00+09:00' }, 201)),
  http.post(apiUrl(endpoints.tokenRefresh), () => ok(mockTokens)),
  http.post(apiUrl(endpoints.logout), () => new HttpResponse(null, { status: 204 })),
  http.get(apiUrl('/api/auth/v1/users/me'), ({ request }) => {
    const authorization = request.headers.get('Authorization');
    if (!authorization) return fail(401, 'AUTH_UNAUTHORIZED');
    if (authorization === 'Bearer mock-expired-token') return fail(401, 'AUTH_TOKEN_EXPIRED');
    if (authorization === 'Bearer mock-guest-token') return fail(403, 'AUTH_FORBIDDEN');
    return ok({ user: { userId: 'mock-user', username: 'ureka', nickname: '규', email: 'mock@example.com' } });
  }),
  mockChatScript('success'),
];
