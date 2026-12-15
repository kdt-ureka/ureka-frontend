import { queryOptions } from '@tanstack/react-query';
import { ApiError } from '@/app/api/ApiError';
import { apiRequest } from '@/app/api/client';
import { endpoints, type Conversation, type Message, type MessageQuota, type Page, type RecommendationResult } from '@/app/api/contract';
import { visitorRequest } from '@/app/api/visitorRequest';
import { getSessionGeneration } from '@/app/api/session';

/** 서버는 연결이 끊겨도 답변을 끝까지 만든다. 처리 중인 메시지가 끝날 때까지 다시 읽는다 */
const PROCESSING_POLL_MS = 2000;

export const conversationsQuery = queryOptions({
  queryKey: ['conversations'],
  queryFn: ({ signal }) => visitorRequest<Page<Conversation>>(endpoints.conversations, { signal }),
});

export type MemberConversation = Conversation & { title: string; updatedAt: string };
interface ConversationPage extends Page<MemberConversation> {
  conversationCount: number;
  conversationLimit: number;
}

export const memberConversationsQuery = () =>
  queryOptions({
    queryKey: ['conversations', 'member-v2', getSessionGeneration()],
    queryFn: async ({ signal }) => {
      async function fetchList() {
        const items: MemberConversation[] = [];
        let cursor: string | null = null;
        let batch: ConversationPage;
        do {
          const query = new URLSearchParams({ limit: '20', ...(cursor ? { cursor } : {}) });
          batch = await apiRequest<ConversationPage>(`${endpoints.conversations}?${query}`, { signal });
          items.push(...batch.items);
          cursor = batch.nextCursor;
        } while (cursor);
        return { ...batch, items };
      }
      try {
        return await fetchList();
      } catch (error) {
        if (error instanceof ApiError && error.code === 'COMMON_INVALID_CURSOR') return fetchList();
        throw error;
      }
    },
  });

export interface AgentAlternative {
  index: number;
  type: 'GENRE' | 'PERSON';
  name: string;
  role?: 'DIRECTOR';
}

interface AgentAlternatives {
  agentAlternatives?: AgentAlternative[];
}

interface ConversationDetail extends AgentAlternatives {
  conversation: MemberConversation;
}

export const conversationQuery = (id: string) =>
  queryOptions({
    queryKey: ['conversation', getSessionGeneration(), id],
    queryFn: async ({ signal }): Promise<MemberConversation & AgentAlternatives> => {
      const { conversation, agentAlternatives } = await apiRequest<ConversationDetail>(endpoints.conversation(id), { signal });
      return { ...conversation, agentAlternatives };
    },
  });

export const renameMemberConversation = (id: string, title: string) =>
  apiRequest<{ conversation: MemberConversation }>(endpoints.conversation(id), { method: 'PATCH', body: { title } });

export const deleteMemberConversation = (id: string) => apiRequest<void>(endpoints.conversation(id), { method: 'DELETE' });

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
  queryOptions<Message[]>({
    queryKey: ['chat-history', personaId],
    queryFn: async ({ signal }) => {
      const { conversation } = await visitorRequest<{ conversation: Conversation | null }>(endpoints.personaConversation(personaId), {
        signal,
      });
      return conversation ? fetchAllMessages(conversation.conversationId, signal) : [];
    },
    refetchInterval: (query) => (query.state.data?.at(-1)?.status === 'PROCESSING' ? PROCESSING_POLL_MS : false),
  });

export const memberChatHistoryQuery = (conversationId: string | null) =>
  queryOptions<Message[]>({
    queryKey: ['conversation-history', getSessionGeneration(), conversationId],
    queryFn: ({ signal }) => (conversationId === null ? Promise.resolve([]) : fetchAllMessages(conversationId, signal)),
    // 실패한 요청도 사용자 질문만 남을 수 있어 서버가 PROCESSING을 반환할 때만 계속 조회한다.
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
