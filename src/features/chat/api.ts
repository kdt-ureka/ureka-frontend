import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from '@/app/api/client';
import { endpoints, type Conversation, type Message, type MessageQuota, type Page, type RecommendationResult } from '@/app/api/contract';
import { visitorRequest } from '@/app/api/visitorRequest';

/** 서버는 연결이 끊겨도 답변을 끝까지 만든다. 처리 중인 메시지가 끝날 때까지 다시 읽는다 */
const PROCESSING_POLL_MS = 2000;

export const conversationsQuery = queryOptions({
  queryKey: ['conversations'],
  queryFn: ({ signal }) => visitorRequest<Page<Conversation>>(endpoints.conversations, { signal }),
});

export const quotaQuery = queryOptions({
  queryKey: ['quota'],
  queryFn: async ({ signal }) => (await visitorRequest<MessageQuota>(endpoints.messageQuota, { signal })).chatQuota,
});

/** 채팅과 따로 세는 장르 추천 한도 */
export const genreQuotaQuery = queryOptions({
  queryKey: ['quota', 'genre'],
  queryFn: async ({ signal }) => (await visitorRequest<MessageQuota>(endpoints.messageQuota, { signal })).genreRecommendationQuota,
});

async function fetchAllMessages(conversationId: string, signal: AbortSignal) {
  // 서버가 최신순으로 주는 모든 페이지를 읽은 뒤 화면 표시 순서로 뒤집는다
  const messages: Message[] = [];
  let cursor: string | null = null;
  do {
    const query = new URLSearchParams({ limit: '100', ...(cursor ? { cursor } : {}) });
    const page: Page<Message> = await apiRequest<Page<Message>>(`${endpoints.conversationMessages(conversationId)}?${query}`, { signal });
    messages.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);
  return messages.reverse();
}

/** 페르소나별 대화 1개의 메시지. 대화가 아직 없으면 빈 목록이다 */
export const chatHistoryQuery = (personaId: string) =>
  queryOptions({
    queryKey: ['chat-history', personaId],
    queryFn: async ({ signal }) => {
      const { conversation } = await visitorRequest<{ conversation: Conversation | null }>(endpoints.personaConversation(personaId), {
        signal,
      });
      return conversation ? fetchAllMessages(conversation.conversationId, signal) : [];
    },
    refetchInterval: (query) => (query.state.data?.at(-1)?.status === 'PROCESSING' ? PROCESSING_POLL_MS : false),
  });

export const deleteConversation = (personaId: string) =>
  visitorRequest<void>(endpoints.personaConversation(personaId), { method: 'DELETE' });

export interface GenreRecommendationRequest {
  personaId: string;
  genreIds: string[];
  previousRecommendationId?: string;
}

export const recommendByGenre = async (body: GenreRecommendationRequest, idempotencyKey: string) =>
  (await visitorRequest<{ recommendation: RecommendationResult }>(endpoints.recommendations, { method: 'POST', body, idempotencyKey }))
    .recommendation;

export const ignoreContent = (contentId: string) =>
  apiRequest<{ contentId: string; ignored: boolean }>(endpoints.ignoredContent(contentId), { method: 'PUT' });
