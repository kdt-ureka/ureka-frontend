import { ApiError } from '@/app/api/ApiError';
import { apiRequest } from '@/app/api/client';
import { endpoints, type AgentJudgment, type AgentVisitRecord, type ChatRequest } from '@/app/api/contract';
import type { AgentKeyword, AgentResult } from './agentStore';

/** 처리 중(202 · PROCESSING)일 때 같은 요청으로 다시 확인하는 간격과 횟수 */
const POLL_MS = 2000;
const JUDGMENT_ATTEMPTS = 15;
const RESULT_ATTEMPTS = 60;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export interface AgentOffer {
  offerId: string;
  expiresAt: string;
  keyword: AgentKeyword;
}

/**
 * API-CHAT-018 방문 판단. 추천하기면 제안을, 아니면 null을 돌려준다.
 * 같은 방문이 처리 중(202)이면 같은 기록으로 다시 확인한다. 끝까지 처리 중이면 개입하지 않는다
 */
export async function requestAgentJudgment(record: AgentVisitRecord): Promise<AgentOffer | null> {
  for (let attempt = 0; attempt < JUDGMENT_ATTEMPTS; attempt += 1) {
    if (attempt > 0) await wait(POLL_MS);
    const data = await apiRequest<AgentJudgment>(endpoints.agentJudgments, { method: 'POST', body: record });
    if ('status' in data) continue;
    if (data.action === 'NONE') return null;
    return { offerId: data.offerId, expiresAt: data.expiresAt, keyword: data.keyword };
  }
  return null;
}

/** API-CHAT-015 완료 응답을 결과 화면 상태로 바꾼다. 카드가 없으면(0편 · 되묻기 · 범위 밖) 0편 안내다 */
function resultOf(request: ChatRequest, conversationId: string): Exclude<AgentResult, { status: 'loading' }> | null {
  if (request.status === 'PROCESSING') return null;
  if (request.status === 'FAILED') return { status: 'error', conversationId };
  const items = request.assistantMessage?.recommendation?.items ?? [];
  return items.length > 0 ? { status: 'done', conversationId, items } : { status: 'empty', conversationId };
}

/**
 * ‘같이 골라보기’: API-CHAT-019로 제안을 접수하고(본문 없음), API-CHAT-015로 결과가 나올 때까지 확인한다.
 * 같은 제안을 다시 접수해도 서버가 한 번만 처리하므로 그대로 다시 보낸다.
 * 접수 전 거절(만료 404 · 대화 상한 409 · 채팅 한도 429 · 긴급 중단)은 오류 안내로 보여 준다
 */
export async function acceptAgentOffer(offerId: string): Promise<Exclude<AgentResult, { status: 'loading' }>> {
  let accepted: ChatRequest;
  try {
    accepted = (await apiRequest<{ chatRequest: ChatRequest }>(endpoints.agentOfferChatRequests(offerId), { method: 'POST' })).chatRequest;
  } catch (error) {
    if (error instanceof ApiError) return { status: 'error', conversationId: null, code: error.code };
    throw error;
  }
  const conversationId = accepted.conversationId ?? null;
  if (!conversationId) return { status: 'error', conversationId: null };
  for (let attempt = 0; attempt < RESULT_ATTEMPTS; attempt += 1) {
    if (attempt > 0) await wait(POLL_MS);
    try {
      const { chatRequest } = await apiRequest<{ chatRequest: ChatRequest }>(endpoints.chatRequest(accepted.chatRequestId));
      const result = resultOf(chatRequest, conversationId);
      if (result) return result;
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
    }
  }
  return { status: 'error', conversationId };
}
