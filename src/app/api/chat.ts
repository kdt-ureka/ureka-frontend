import { ApiError, classifyApiError, findDetail, invalidResponse, readEnvelope } from './ApiError';
import { apiRequest } from './client';
import { endpoints, type ChatRequest, type ChatStreamEvent } from './contract';
import { authorizedFetch, getSessionGeneration, sessionChanged } from './session';
import { parseSseStream } from './sse';

export type { ChatStreamEvent };

export type ChatOutcome =
  | { status: 'completed'; assistantMessageId: string }
  /** 스트림을 끝까지 못 받았지만 서버는 답변을 끝냈다. 메시지 목록을 다시 읽어 화면을 맞춘다 */
  | { status: 'finished'; chatRequestId: string }
  | { status: 'failed'; code: string; message: string; quotaCharged: boolean }
  /** 서버 상태를 확인하지 못했다. 성공도 실패도 아니므로 메시지 목록을 다시 불러와야 한다 */
  | { status: 'unknown'; chatRequestId: string };

export interface SendChatMessageParams {
  personaId: string;
  /** undefined는 전환 전 API, null은 새 대화의 첫 메시지 */
  conversationId?: string | null;
  onReplay?: (reference: { conversationId: string; chatRequestId: string; userMessageId?: string }) => void;
  text: string;
  conditions?: unknown;
  finalOverrides?: unknown;
  agentAlternativeIndex?: number;
  /** 메시지 하나당 한 번 만들어 재전송에도 그대로 쓴다 */
  idempotencyKey: string;
  signal?: AbortSignal;
  onEvent?: (event: ChatStreamEvent) => void;
  recoveryIntervalMs?: number;
  recoveryAttempts?: number;
}

const STREAM_EVENTS: ReadonlySet<string> = new Set(['accepted', 'delta', 'result', 'done', 'error']);

export function createIdempotencyKey() {
  return crypto.randomUUID();
}

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function requireChatRequest(data: { chatRequest?: ChatRequest } | null | undefined, status: number) {
  if (!data?.chatRequest) throw invalidResponse(status);
  return data.chatRequest;
}

function outcomeOf(chatRequest: ChatRequest): ChatOutcome | null {
  if (chatRequest.status === 'PROCESSING') return null;
  if (chatRequest.status === 'FAILED' && chatRequest.error) {
    return { status: 'failed', ...chatRequest.error, quotaCharged: chatRequest.quotaCharged === true };
  }
  if (chatRequest.status === 'COMPLETED') return { status: 'finished', chatRequestId: chatRequest.chatRequestId };
  return { status: 'unknown', chatRequestId: chatRequest.chatRequestId };
}

/**
 * API-CHAT-015로 최종 상태를 확인한다. 접수된 요청이라 일시적 실패로 포기하지 않는다.
 * 호출자가 새 키로 다시 보내면 이중 차감되므로 끝까지 모르면 예외 대신 unknown을 돌려준다.
 */
async function recover(
  chatRequestId: string,
  { signal, onReplay, recoveryIntervalMs = 2000, recoveryAttempts = 15 }: SendChatMessageParams,
): Promise<ChatOutcome> {
  for (let attempt = 0; attempt < recoveryAttempts; attempt += 1) {
    if (attempt > 0) await wait(recoveryIntervalMs, signal);
    try {
      const data = await apiRequest<{ chatRequest?: ChatRequest } | undefined>(endpoints.chatRequest(chatRequestId), { signal });
      const request = requireChatRequest(data, 200);
      if (request.conversationId)
        onReplay?.({ conversationId: request.conversationId, chatRequestId, userMessageId: request.userMessageId ?? undefined });
      const outcome = outcomeOf(request);
      if (outcome) return outcome;
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      const kind = classifyApiError(error);
      if (kind === 'auth' || kind === 'not-found') throw error;
      if (error.code === 'SESSION_REFRESH_FAILED') break;
    }
  }
  return { status: 'unknown', chatRequestId };
}

interface StreamResult {
  outcome: ChatOutcome | null;
  chatRequestId: string | null;
}

/** 최종 이벤트 없이 끝나거나 읽기에 실패하면 outcome이 null이다 */
async function readStream(body: ReadableStream<Uint8Array>, { onEvent, signal }: SendChatMessageParams): Promise<StreamResult> {
  let chatRequestId: string | null = null;
  let inHandler = false;
  try {
    for await (const frame of parseSseStream(body)) {
      if (!STREAM_EVENTS.has(frame.event)) continue;
      const event = { event: frame.event, data: JSON.parse(frame.data) } as ChatStreamEvent;
      if (event.event === 'accepted') chatRequestId = event.data.chatRequestId;
      inHandler = true;
      onEvent?.(event);
      inHandler = false;
      if (event.event === 'done')
        return { outcome: { status: 'completed', assistantMessageId: event.data.assistantMessageId }, chatRequestId };
      if (event.event === 'error') {
        const { code, message, quotaCharged } = event.data;
        return { outcome: { status: 'failed', code, message, quotaCharged: quotaCharged === true }, chatRequestId };
      }
    }
  } catch (error) {
    if (inHandler || signal?.aborted) throw error;
  }
  return { outcome: null, chatRequestId };
}

function post({
  personaId,
  conversationId,
  text,
  conditions,
  finalOverrides,
  agentAlternativeIndex,
  idempotencyKey,
  signal,
}: SendChatMessageParams) {
  const path = conversationId === undefined ? endpoints.chatRequests(personaId) : endpoints.conversationChatRequests;
  return authorizedFetch(path, {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ conversationId, text, conditions, finalOverrides, agentAlternativeIndex }),
  });
}

async function handleResponse(response: Response, params: SendChatMessageParams, isResend: boolean): Promise<ChatOutcome | 'disconnected'> {
  const isStream = response.ok && response.body && response.headers.get('Content-Type')?.includes('text/event-stream');
  if (isStream) {
    const { outcome, chatRequestId } = await readStream(response.body as ReadableStream<Uint8Array>, params);
    if (outcome) return outcome;
    return chatRequestId ? recover(chatRequestId, params) : 'disconnected';
  }
  try {
    const chatRequest = requireChatRequest(
      await readEnvelope<{ chatRequest?: ChatRequest } | undefined>(response, params.signal),
      response.status,
    );
    if (params.conversationId !== undefined) {
      const { chatRequestId, conversationId } = chatRequest;
      if (!chatRequestId || !conversationId) throw invalidResponse(response.status);
      params.onReplay?.({ conversationId, chatRequestId });
      return recover(chatRequestId, params);
    }
    return outcomeOf(chatRequest) ?? recover(chatRequest.chatRequestId, params);
  } catch (error) {
    // 첫 전송의 409는 같은 대화의 다른 요청일 수 있다. 그 답변을 이 메시지 결과로 넘기면 안 되므로 재전송일 때만 따라간다
    const inProgressId =
      params.conversationId === undefined && isResend && error instanceof ApiError && error.code === 'CHAT_REQUEST_IN_PROGRESS'
        ? findDetail(error, 'chatRequestId')
        : undefined;
    if (inProgressId) return recover(inProgressId, params);
    throw error;
  }
}

/**
 * 메시지를 보내고 답변 스트림을 끝까지 처리한다.
 * accepted 전에 끊기면 같은 키로 1회 재전송하고, 뒤에 끊기면 새로 보내지 않고 상태를 조회한다.
 */
export async function sendChatMessage(params: SendChatMessageParams): Promise<ChatOutcome> {
  const startedAt = getSessionGeneration();
  for (let attempt = 0; attempt < 2; attempt += 1) {
    // 재전송 사이에 계정이 바뀌면 A의 메시지가 B의 토큰으로 나가므로 멈춘다
    if (getSessionGeneration() !== startedAt) throw sessionChanged();
    try {
      const result = await handleResponse(await post(params), params, attempt > 0);
      if (result !== 'disconnected') return result;
    } catch (error) {
      if (!(error instanceof ApiError) || error.code !== 'NETWORK_ERROR') throw error;
    }
  }
  throw new ApiError({ status: 0, code: 'NETWORK_ERROR', message: '네트워크 연결을 확인해 주세요.' });
}
