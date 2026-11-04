// 가짜 HTTP 응답과 SSE 스트림을 만드는 테스트 도구
export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });
export const ok = (data: unknown, status = 200) => json({ data, meta: { requestId: 'req_1' } }, status);
export const fail = (status: number, code: string, details: unknown[] = []) =>
  json({ error: { code, message: '안내 문구', details }, meta: { requestId: 'req_2' } }, status);

export function sse(chunks: Array<string | Uint8Array>, options: { failAfter?: boolean } = {}) {
  const encoder = new TextEncoder();
  const queue = [...chunks];
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      const chunk = queue.shift();
      if (chunk !== undefined) controller.enqueue(typeof chunk === 'string' ? encoder.encode(chunk) : chunk);
      else if (options.failAfter) controller.error(new TypeError('network'));
      else controller.close();
    },
  });
  return new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
}
export const frame = (event: string, data: unknown) => `event: ${event}\nid: x:1\ndata: ${JSON.stringify(data)}\n\n`;
export const accepted = frame('accepted', {
  requestId: 'r',
  chatRequestId: 'chatreq_1',
  conversationId: 'conv_1',
  userMessageId: 'msg_1',
  quota: { limit: 30, used: 1, remaining: 29, resetsAt: '2026-11-05T00:00:00+09:00' },
  quotaCharged: true,
});
export const done = frame('done', { chatRequestId: 'chatreq_1', assistantMessageId: 'msg_2', quotaCharged: true });
