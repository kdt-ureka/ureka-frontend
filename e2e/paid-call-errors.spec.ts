import { expect, test } from '@playwright/test';
import { createCustomPersona, login, openCustomChat, sendMessage } from './helpers';

const PAUSED = 'AI 기능을 일시 중단했어요. 잠시 후 다시 시도해 주세요.';
const UNAVAILABLE = '지금은 AI 요청을 처리할 수 없어요. 잠시 후 다시 시도해 주세요.';
const CHARGED = '이미 차감된 질문 횟수는 돌아오지 않아요.';

const chatFailures = [
  { name: 'SSE 직접 수신', delivery: 'sse', code: 'CHAT_PAID_CALLS_PAUSED', quotaCharged: true, message: PAUSED },
  { name: '연결 종료 뒤 상태 조회', delivery: 'status', code: 'CHAT_PAID_CALLS_PAUSED', quotaCharged: true, message: PAUSED },
  { name: '상태 조회 미차감', delivery: 'status', code: 'CHAT_PAID_CALLS_PAUSED', quotaCharged: false, message: PAUSED },
  { name: '상태 조회 차감 플래그 누락', delivery: 'status', code: 'CHAT_PAID_CALLS_PAUSED', quotaCharged: undefined, message: PAUSED },
  { name: '접수 전 긴급 중단', delivery: 'http', code: 'CHAT_PAID_CALLS_PAUSED', quotaCharged: false, message: PAUSED },
  { name: '접수 전 저장소 장애', delivery: 'http', code: 'CHAT_PAID_CALL_STORE_UNAVAILABLE', quotaCharged: false, message: UNAVAILABLE },
];

for (const { name, delivery, code, quotaCharged, message } of chatFailures) {
  test(name, async ({ page }) => {
    const calls: string[] = [];
    await page.exposeFunction('recordPaidCallTestRequest', (method: string) => calls.push(method));
    await page.addInitScript(
      ({ delivery, code, quotaCharged }) => {
        // 요청 한 종류만 바꾸고 로그인·페르소나 등은 기존 브라우저 MSW를 이용한다.
        const originalFetch = window.fetch.bind(window);
        const record = (window as unknown as { recordPaidCallTestRequest: (method: string) => Promise<void> }).recordPaidCallTestRequest;
        const chatRequestId = 'paid-call-test-request';
        const error = { code, message: '서버 내부 문구' };
        window.fetch = async (input, init) => {
          const rawUrl = input instanceof Request ? input.url : String(input);
          const path = new URL(rawUrl, location.origin).pathname;
          const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
          if (method === 'POST' && path.endsWith('/chat-requests')) {
            await record(method);
            if (delivery === 'http') return Response.json({ error }, { status: 503 });
            const accepted = {
              requestId: 'request-id',
              chatRequestId,
              conversationId: 'conversation-id',
              userMessageId: 'message-id',
              quota: { used: quotaCharged ? 1 : 0, remaining: quotaCharged ? 29 : 30, limit: 30, resetsAt: '2026-11-25T00:00:00+09:00' },
              quotaCharged,
            };
            let body = `event: accepted\ndata: ${JSON.stringify(accepted)}\n\n`;
            if (delivery === 'sse') body += `event: error\ndata: ${JSON.stringify({ chatRequestId, ...error, quotaCharged })}\n\n`;
            return new Response(body, { headers: { 'Content-Type': 'text/event-stream' } });
          }
          if (method === 'GET' && path.endsWith(`/chat-requests/${chatRequestId}`)) {
            await record(method);
            return Response.json({ data: { chatRequest: { chatRequestId, status: 'FAILED', error, quotaCharged } } });
          }
          return originalFetch(input, init);
        };
      },
      { delivery, code, quotaCharged },
    );
    await login(page);
    await createCustomPersona(page);
    await openCustomChat(page);
    await sendMessage(page, '영화 추천');

    await expect(page.getByRole('alert').filter({ hasText: message })).toBeVisible();
    await expect(page.getByText(CHARGED, { exact: true })).toHaveCount(quotaCharged ? 1 : 0);
    expect(calls).toEqual(delivery === 'status' ? ['POST', 'GET'] : ['POST']);
  });
}

const genreFailures = [
  {
    name: '비회원 공유 상한은 개인 남은 횟수와 별도로 표시한다',
    status: 429,
    code: 'CHAT_GUEST_DAILY_LIMIT_EXCEEDED',
    message: '오늘 비회원 전체 추천 한도에 도달했어요. 내일 다시 이용할 수 있어요.',
  },
  { name: '장르 추천 긴급 중단 안내', status: 503, code: 'CHAT_PAID_CALLS_PAUSED', message: PAUSED },
  { name: '장르 추천 저장소 장애 안내', status: 503, code: 'CHAT_PAID_CALL_STORE_UNAVAILABLE', message: UNAVAILABLE },
];

for (const { name, status, code, message } of genreFailures) {
  test(name, async ({ page }) => {
    await page.addInitScript(
      ({ status, code }) => {
        const originalFetch = window.fetch.bind(window);
        window.fetch = async (input, init) => {
          const rawUrl = input instanceof Request ? input.url : String(input);
          const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
          if (method === 'POST' && new URL(rawUrl, location.origin).pathname === '/api/chat/v1/recommendations') {
            return Response.json({ error: { code, message: '서버 내부 문구' } }, { status });
          }
          return originalFetch(input, init);
        };
      },
      { status, code },
    );
    await page.goto('/persona/system-rekkang/recommend');
    await expect(page.getByText('3/3', { exact: true })).toBeVisible();
    const movieDrama = page.getByRole('button', { name: /^영화·드라마/ });
    if ((await movieDrama.getAttribute('aria-expanded')) !== 'true') await movieDrama.click();
    for (const genre of ['로맨스', '코미디', '스릴러']) await page.getByRole('button', { name: genre, exact: true }).click();
    await page.getByRole('button', { name: '추천받기', exact: true }).click();

    await expect(page.getByRole('alert')).toHaveText(message);
    await expect(page.getByText('3/3', { exact: true })).toBeVisible();
    await expect(page.getByText('오늘 장르 추천 횟수를 모두 사용했어요.', { exact: false })).toHaveCount(0);
  });
}
