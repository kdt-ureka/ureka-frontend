import { delay, http, HttpResponse, type HttpHandler } from 'msw';
import {
  endpoints,
  type ChatRequest,
  type ChatStreamEvent,
  type ContentDetail,
  type ContentSummary,
  type Message,
  type Persona,
  type Preferences,
  type Quota,
  type RatingContent,
  type RecommendationResult,
  type SearchHit,
} from '@/app/api/contract';
import { catalogs, contents, editorialContents, MOCK_EMAIL_CODE, systemPersonas, terms, type MockContent } from './data';
import { passwordSchema } from '@/features/validation';
import { mockEmailVerifications, mockProof } from './emailVerifications';
import { apiUrl, fail, handlers, mockTokens, ok } from './handlers';
import { getMockChatDelay, getMockChatScenario, mockState, nextMockId, saveMockState } from './state';

// 화면 전체를 눌러 볼 수 있는 상태 있는 가짜 API. handlers.ts의 고정 응답보다 먼저 일치한다.
const GUEST_TOKEN = 'mock-guest-token';
const RESET_AT = '2026-11-05T00:00:00+09:00';
const LIMITS = { guest: 3, member: 30 };
const GENRE_LIMITS = { guest: 3, member: 10 };

const url = (path: string) => apiUrl(path);
const noContent = () => new HttpResponse(null, { status: 204 });
const now = () => new Date().toISOString();

type Actor = { kind: 'guest'; owner: 'guest' } | { kind: 'member'; owner: string } | { kind: 'none'; owner: '' };

function actorOf(request: Request): Actor {
  const authorization = request.headers.get('Authorization');
  if (!authorization) return { kind: 'none', owner: '' };
  if (authorization === `Bearer ${GUEST_TOKEN}`) return { kind: 'guest', owner: 'guest' };
  const owner = mockState.currentUserId;
  return owner ? { kind: 'member', owner } : { kind: 'none', owner: '' };
}

const unauthorized = () => fail(401, 'AUTH_UNAUTHORIZED');
const forbidden = () => fail(403, 'AUTH_FORBIDDEN');

function memberOnly(request: Request) {
  const actor = actorOf(request);
  if (actor.kind === 'none') return { denied: unauthorized() };
  if (actor.kind === 'guest') return { denied: forbidden() };
  return { owner: actor.owner };
}

function preferencesOf(owner: string): Preferences {
  return (
    mockState.customPersonas[owner]?.preferences ?? { genreIds: [], ottProviderIds: mockState.ottPreferences[owner] ?? [], eraIds: [] }
  );
}

function currentUser() {
  return mockState.users.find((user) => user.userId === mockState.currentUserId) ?? null;
}

function publicUser() {
  const user = currentUser();
  if (!user) return null;
  return { userId: user.userId, username: user.username, nickname: user.nickname, email: user.email };
}

function authResult(status: number) {
  return ok({ user: publicUser(), ...mockTokens, nextPath: '/' }, status);
}

function quotaOf(actor: Actor): Quota {
  const limit = actor.kind === 'guest' ? LIMITS.guest : LIMITS.member;
  const used = mockState.quotaUsed[actor.owner] ?? 0;
  return { limit, used, remaining: Math.max(0, limit - used), resetsAt: RESET_AT };
}

function genreQuotaOf(actor: Actor): Quota {
  const limit = actor.kind === 'guest' ? GENRE_LIMITS.guest : GENRE_LIMITS.member;
  const used = mockState.genreQuotaUsed[actor.owner] ?? 0;
  return { limit, used, remaining: Math.max(0, limit - used), resetsAt: RESET_AT };
}

function findPersona(personaId: string, owner: string): Persona | undefined {
  return (
    systemPersonas.find((persona) => persona.personaId === personaId) ??
    (mockState.customPersonas[owner]?.personaId === personaId ? mockState.customPersonas[owner] : undefined)
  );
}

/** 페르소나를 지우고 다시 만들어도 대화가 이어지도록 커스텀은 소유자 기준으로 찾는다 */
function findConversation(owner: string, persona: Persona) {
  return mockState.conversations.find(
    (conversation) =>
      conversation.owner === owner &&
      (persona.type === 'CUSTOM' ? conversation.personaType === 'CUSTOM' : conversation.personaId === persona.personaId),
  );
}

function publicConversation(conversation: ReturnType<typeof findConversation>) {
  if (!conversation) return null;
  const { conversationId, personaId, personaType, lastMessageAt, title, updatedAt } = conversation;
  return { conversationId, personaId, personaType, lastMessageAt, title: title ?? '새 대화', updatedAt };
}

function ensureConversation(owner: string, persona: Persona) {
  const found = findConversation(owner, persona);
  if (found) {
    found.personaId = persona.personaId;
    return found;
  }
  return newConversation(owner, persona);
}

function newConversation(owner: string, persona: Persona, title?: string) {
  const conversation = {
    title,
    conversationId: nextMockId('conversation'),
    personaId: persona.personaId,
    personaType: persona.type,
    lastMessageAt: null,
    updatedAt: now(),
    owner,
    messages: [],
  };
  mockState.conversations.unshift(conversation);
  return conversation;
}

function detailOf(content: MockContent): ContentDetail {
  const detail: Partial<MockContent> = { ...content };
  delete detail.externalRating;
  return detail as ContentDetail;
}

function summaryOf(detail: ContentDetail): ContentSummary {
  const { contentId, title, originalTitle, releaseYear, contentTypeId, genreIds, runtimeMinutes, description, posterUrl } = detail;
  return { contentId, title, originalTitle, releaseYear, contentTypeId, genreIds, runtimeMinutes, description, posterUrl };
}

function buildRecommendation(owner: string, personaId: string): RecommendationResult {
  const hidden = new Set([...(mockState.lastShown[owner] ?? []), ...(mockState.ignored[owner] ?? [])]);
  const picked = contents.filter((content) => !hidden.has(content.contentId) && content.watchProviders.length > 0).slice(0, 3);
  mockState.lastShown[owner] = picked.map((content) => content.contentId);
  const recommendationId = nextMockId('recommendation');
  mockState.recommendationRuns[recommendationId] = { owner, contentIds: picked.map((content) => content.contentId) };
  return {
    recommendationId,
    personaId,
    shortage: picked.length < 3,
    aiGenerated: true,
    createdAt: now(),
    items: picked.map((content) => ({
      content: summaryOf(content),
      reason: `${content.title}은 지금 요청한 분위기에 잘 맞아요.`,
      watchProviders: content.watchProviders,
      externalRating: content.externalRating,
    })),
  };
}

function streamChat(events: ChatStreamEvent[], chatRequestId: string, delayMs: number, signal: AbortSignal) {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      for (const [index, { event, data }] of events.entries()) {
        if (signal.aborted) return;
        if (delayMs > 0) await delay(delayMs);
        if (signal.aborted) return;
        try {
          controller.enqueue(encoder.encode(`event: ${event}\nid: ${chatRequestId}:${index + 1}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          return;
        }
      }
      try {
        controller.close();
      } catch {
        // 취소된 스트림은 이미 닫혀 있다
      }
    },
  });
  return new HttpResponse(body, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' } });
}

const REPLY = ['요청하신 분위기에 ', '맞는 작품을 ', '골라 봤어요.'];

function postChat(multi: boolean) {
  return http.post(
    url(multi ? endpoints.conversationChatRequests : '/api/chat/v1/personas/:personaId/chat-requests'),
    async ({ request, params }) => {
      const actor = actorOf(request);
      if (actor.kind === 'none') return unauthorized();
      if (multi && actor.kind !== 'member') return fail(403, 'CHAT_LOGIN_REQUIRED');
      const body = (await request.json()) as { text: string; conversationId?: string | null };
      if (multi && body.conversationId !== null && typeof body.conversationId !== 'string') return fail(400, 'COMMON_INVALID_INPUT');
      const persona = multi ? mockState.customPersonas[actor.owner] : findPersona(String(params.personaId), actor.owner);
      if (!persona) return fail(404, 'COMMON_NOT_FOUND');
      if (persona.type === 'CUSTOM' && actor.kind !== 'member') return forbidden();
      const { personaId } = persona;
      const requestBody = JSON.stringify(body);

      const key = request.headers.get('Idempotency-Key') ?? '';
      const previous = mockState.chatRecords.find((record) => record.key === key && record.owner === actor.owner);
      if (previous) {
        if (multi && previous.requestBody !== requestBody) return fail(409, 'COMMON_IDEMPOTENCY_CONFLICT');
        if (multi && !mockState.conversations.some(({ conversationId }) => conversationId === previous.conversationId))
          return fail(404, 'COMMON_NOT_FOUND');
        const chatRequest: ChatRequest = {
          chatRequestId: previous.chatRequestId,
          ...(multi && { conversationId: previous.conversationId }),
          status: previous.assistantMessage?.status ?? 'PROCESSING',
          quotaCharged: true,
          error: null,
        };
        return ok({ chatRequest });
      }

      const scenario = getMockChatScenario();
      if (scenario === 'limit' || quotaOf(actor).remaining === 0) {
        return fail(429, 'CHAT_DAILY_LIMIT_EXCEEDED');
      }

      const { text } = body;
      const owned = mockState.conversations.filter((item) => item.owner === actor.owner);
      const existing = owned.find((item) => item.conversationId === body.conversationId);
      if (multi && body.conversationId && !existing) return fail(404, 'COMMON_NOT_FOUND');
      if (multi && body.conversationId === null && owned.length >= 10) return fail(409, 'CHAT_CONVERSATION_LIMIT_EXCEEDED');
      const title =
        [
          ...text
            .normalize('NFC')
            .replace(/[\p{Cc}\s]+/gu, ' ')
            .trim(),
        ]
          .slice(0, 30)
          .join('') || '새 대화';
      const conversation = multi ? (existing ?? newConversation(actor.owner, persona, title)) : ensureConversation(actor.owner, persona);
      mockState.quotaUsed[actor.owner] = (mockState.quotaUsed[actor.owner] ?? 0) + 1;
      const stamp = now();
      const userMessage: Message = {
        messageId: nextMockId('message'),
        role: 'USER',
        text,
        status: 'COMPLETED',
        recommendation: null,
        createdAt: stamp,
      };
      conversation.messages.push(userMessage);
      conversation.lastMessageAt = stamp;
      conversation.updatedAt = stamp;

      const chatRequestId = nextMockId('chat-request');
      const accepted: ChatStreamEvent = {
        event: 'accepted',
        data: {
          requestId: 'mock-request',
          chatRequestId,
          conversationId: conversation.conversationId,
          userMessageId: userMessage.messageId,
          quota: quotaOf(actor),
          quotaCharged: true,
        },
      };

      const failed: Message = {
        messageId: nextMockId('message'),
        role: 'ASSISTANT',
        text: '',
        status: 'FAILED',
        recommendation: null,
        createdAt: stamp,
      };
      if (scenario === 'ai-timeout') {
        conversation.messages.push(failed);
        if (multi)
          mockState.chatRecords.push({
            chatRequestId,
            conversationId: conversation.conversationId,
            userMessageId: userMessage.messageId,
            assistantMessage: failed,
            key,
            requestBody,
            owner: actor.owner,
          });
        saveMockState();
        return streamChat(
          [accepted, { event: 'error', data: { chatRequestId, code: 'AI_TIMEOUT', message: '가짜 오류 응답입니다.', quotaCharged: true } }],
          chatRequestId,
          getMockChatDelay(),
          request.signal,
        );
      }

      const recommendation = buildRecommendation(actor.owner, personaId);
      const assistantMessage: Message = {
        messageId: nextMockId('message'),
        role: 'ASSISTANT',
        text: REPLY.join(''),
        status: 'COMPLETED',
        recommendation,
        createdAt: stamp,
      };
      conversation.messages.push(assistantMessage);
      mockState.chatRecords.push({
        chatRequestId,
        conversationId: conversation.conversationId,
        userMessageId: userMessage.messageId,
        assistantMessage,
        key,
        requestBody,
        owner: actor.owner,
      });
      saveMockState();

      const deltas: ChatStreamEvent[] = REPLY.map((part) => ({ event: 'delta', data: { chatRequestId, text: part } }));
      if (multi && scenario === 'drop-before-accepted') return streamChat([], chatRequestId, getMockChatDelay(), request.signal);
      if (scenario === 'drop-after-delta') return streamChat([accepted, deltas[0]], chatRequestId, getMockChatDelay(), request.signal);
      return streamChat(
        [
          accepted,
          ...deltas,
          { event: 'result', data: { chatRequestId, recommendation } },
          { event: 'done', data: { chatRequestId, assistantMessageId: assistantMessage.messageId, quotaCharged: true } },
        ],
        chatRequestId,
        getMockChatDelay(),
        request.signal,
      );
    },
  );
}

const chatHandlers: HttpHandler[] = [
  postChat(false),
  postChat(true),
  http.get(url('/api/chat/v1/chat-requests/:chatRequestId'), ({ request, params }) => {
    const actor = actorOf(request);
    const record = mockState.chatRecords.find((item) => item.chatRequestId === params.chatRequestId && item.owner === actor.owner);
    if (!record) return fail(404, 'COMMON_NOT_FOUND');
    const chatRequest: ChatRequest = {
      chatRequestId: record.chatRequestId,
      conversationId: record.conversationId,
      userMessageId: record.userMessageId,
      status: record.assistantMessage?.status ?? 'PROCESSING',
      quotaCharged: true,
      error: record.assistantMessage?.status === 'FAILED' ? { code: 'AI_TIMEOUT', message: '가짜 오류 응답입니다.' } : null,
    };
    return ok({ chatRequest });
  }),
  http.get(url(endpoints.messageQuota), ({ request }) => {
    const actor = actorOf(request);
    if (actor.kind === 'none') return unauthorized();
    return ok({ chatQuota: quotaOf(actor), genreRecommendationQuota: genreQuotaOf(actor) });
  }),
  http.get(url(endpoints.conversations), ({ request }) => {
    const actor = actorOf(request);
    if (actor.kind === 'none') return unauthorized();
    const owned = mockState.conversations.filter((item) => item.owner === actor.owner);
    owned.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.conversationId.localeCompare(a.conversationId));
    return ok({ items: owned.map(publicConversation), nextCursor: null, conversationCount: owned.length, conversationLimit: 10 });
  }),
  http.get(url('/api/chat/v1/conversations/:conversationId'), ({ request, params }) => {
    const { owner, denied } = memberOnly(request);
    if (denied) return denied;
    const item = mockState.conversations.find((item) => item.owner === owner && item.conversationId === params.conversationId);
    return item ? ok({ conversation: publicConversation(item) }) : fail(404, 'COMMON_NOT_FOUND');
  }),
  http.patch(url('/api/chat/v1/conversations/:conversationId'), async ({ request, params }) => {
    const { owner, denied } = memberOnly(request);
    if (denied) return denied;
    const item = mockState.conversations.find((item) => item.owner === owner && item.conversationId === params.conversationId);
    if (!item) return fail(404, 'COMMON_NOT_FOUND');
    const { title } = (await request.json()) as { title: string };
    item.title = title;
    saveMockState();
    return ok({ conversation: publicConversation(item) });
  }),
  http.delete(url('/api/chat/v1/conversations/:conversationId'), ({ request, params }) => {
    const { owner, denied } = memberOnly(request);
    if (denied) return denied;
    const item = mockState.conversations.find((item) => item.owner === owner && item.conversationId === params.conversationId);
    if (!item) return fail(404, 'COMMON_NOT_FOUND');
    if (item.messages.at(-1)?.status === 'PROCESSING') return fail(409, 'CHAT_REQUEST_IN_PROGRESS');
    mockState.conversations = mockState.conversations.filter((conversation) => conversation !== item);
    saveMockState();
    return noContent();
  }),
  http.get(url('/api/chat/v1/personas/:personaId/conversation'), ({ request, params }) => {
    const actor = actorOf(request);
    if (actor.kind === 'none') return unauthorized();
    const persona = findPersona(String(params.personaId), actor.owner);
    if (!persona) return fail(404, 'COMMON_NOT_FOUND');
    return ok({ conversation: publicConversation(findConversation(actor.owner, persona)) });
  }),
  http.get(url('/api/chat/v1/conversations/:conversationId/messages'), ({ request, params }) => {
    const actor = actorOf(request);
    const conversation = mockState.conversations.find(
      (item) => item.conversationId === params.conversationId && item.owner === actor.owner,
    );
    if (!conversation) return fail(404, 'COMMON_NOT_FOUND');
    return ok({ items: [...conversation.messages].reverse(), nextCursor: null });
  }),
  http.delete(url('/api/chat/v1/personas/:personaId/conversation'), ({ request, params }) => {
    const actor = actorOf(request);
    if (actor.kind === 'none') return unauthorized();
    const persona = findPersona(String(params.personaId), actor.owner);
    const conversation = persona && findConversation(actor.owner, persona);
    if (conversation) mockState.conversations = mockState.conversations.filter((item) => item !== conversation);
    saveMockState();
    return noContent();
  }),
  http.post(url(endpoints.recommendations), async ({ request }) => {
    const actor = actorOf(request);
    if (actor.kind === 'none') return unauthorized();
    if (genreQuotaOf(actor).remaining === 0) return fail(429, 'CHAT_DAILY_LIMIT_EXCEEDED');
    const { personaId } = (await request.json()) as { personaId: string };
    mockState.genreQuotaUsed[actor.owner] = (mockState.genreQuotaUsed[actor.owner] ?? 0) + 1;
    const recommendation = buildRecommendation(actor.owner, personaId);
    saveMockState();
    return ok({ recommendation }, 201);
  }),
  http.get(url(endpoints.activity), ({ request }) => {
    const { owner, denied } = memberOnly(request);
    if (denied) return denied;
    const watched = new Set(mockState.watched.filter((item) => item.owner === owner).map((item) => item.contentId));
    return ok({ watchedCount: watched.size });
  }),
  http.get(url(endpoints.preferences), ({ request }) => {
    const { owner, denied } = memberOnly(request);
    if (denied) return denied;
    return ok({ preferences: preferencesOf(owner) });
  }),
  http.patch(url(endpoints.preferences), async ({ request }) => {
    const { owner, denied } = memberOnly(request);
    if (denied) return denied;
    const { ottProviderIds } = (await request.json()) as { ottProviderIds: string[] };
    const persona = mockState.customPersonas[owner];
    if (persona?.preferences) persona.preferences.ottProviderIds = ottProviderIds;
    mockState.ottPreferences[owner] = ottProviderIds;
    saveMockState();
    return ok({ preferences: preferencesOf(owner) });
  }),
  http.put(url('/api/chat/v1/users/me/ignored-contents/:contentId'), ({ request, params }) => {
    const { owner, denied } = memberOnly(request);
    if (denied) return denied;
    const contentId = String(params.contentId);
    mockState.ignored[owner] = [...new Set([...(mockState.ignored[owner] ?? []), contentId])];
    saveMockState();
    return ok({ contentId, ignored: true });
  }),
  http.post(url('/api/chat/v1/contents/:contentId/watch-clicks'), async ({ request, params }) => {
    const actor = actorOf(request);
    if (actor.kind === 'none') return unauthorized();
    const contentId = String(params.contentId);
    const { ottProviderId, recommendationRunId } = (await request.json()) as { ottProviderId: string; recommendationRunId?: string };
    if (recommendationRunId !== undefined) {
      if (actor.kind !== 'member') return forbidden();
      const run = mockState.recommendationRuns[recommendationRunId];
      if (run?.owner !== actor.owner || !run.contentIds.includes(contentId)) return fail(404, 'CHAT_RECOMMENDATION_NOT_FOUND');
    }
    const target = contents
      .find((item) => item.contentId === contentId)
      ?.watchProviders.find((item) => item.ottProviderId === ottProviderId);
    if (!target?.available) return fail(404, 'COMMON_NOT_FOUND');
    if (recommendationRunId !== undefined) {
      const clicks = (mockState.ratingClicks[actor.owner] ??= {});
      clicks[contentId] ??= now();
    }
    const link = `https://example.com/watch/${ottProviderId}`;
    mockState.watched.push({ contentId, ottProviderId, owner: actor.owner });
    saveMockState();
    return ok({ contentId, ottProviderId, targetUrl: link, watched: true }, 201);
  }),
];

const personaHandlers: HttpHandler[] = [
  http.get(url(endpoints.personas), ({ request }) => {
    const actor = actorOf(request);
    if (actor.kind === 'none') return unauthorized();
    return ok({ systemPersonas, customPersona: mockState.customPersonas[actor.owner] ?? null });
  }),
  http.post(url(endpoints.personas), async ({ request }) => {
    const { owner, denied } = memberOnly(request);
    if (denied) return denied;
    if (mockState.customPersonas[owner]) return fail(409, 'PERSONA_CUSTOM_EXISTS');
    const body = (await request.json()) as Partial<Preferences> & { genreIds: string[] };
    const { genreIds, ottProviderIds = [], eraIds = [], countryCodes = [] } = body;
    if (genreIds.length < 3) return fail(400, 'COMMON_INVALID_INPUT', [{ field: 'genreIds', reason: 'MIN_SIZE' }]);
    const persona: Persona = {
      personaId: nextMockId('persona'),
      type: 'CUSTOM',
      name: '나의 렉캉이',
      description: '내 취향을 기억하는 AI 페르소나',
      preferences: { genreIds, ottProviderIds, eraIds, countryCodes },
    };
    mockState.customPersonas[owner] = persona;
    saveMockState();
    return ok({ persona }, 201);
  }),
  http.patch(url('/api/chat/v1/personas/:personaId'), async ({ request, params }) => {
    const { owner, denied } = memberOnly(request);
    if (denied) return denied;
    const persona = mockState.customPersonas[owner];
    if (persona?.personaId !== params.personaId) return fail(404, 'COMMON_NOT_FOUND');
    const { preferences, ...patch } = (await request.json()) as {
      name?: string;
      preferences?: Partial<Preferences>;
    };
    Object.assign(persona, patch);
    if (preferences) {
      persona.preferences = { genreIds: [], ottProviderIds: [], eraIds: [], ...persona.preferences, ...preferences };
    }
    saveMockState();
    return ok({ persona });
  }),
];

const authHandlers: HttpHandler[] = [
  http.post(url(endpoints.tokenRefresh), () => (mockState.currentUserId ? ok(mockTokens) : fail(401, 'AUTH_REFRESH_TOKEN_INVALID'))),
  http.post(url(endpoints.logout), () => {
    mockState.currentUserId = null;
    saveMockState();
    return noContent();
  }),
  http.post(url(endpoints.login), async ({ request }) => {
    const { loginId, password } = (await request.json()) as { loginId: string; password: string };
    const id = loginId.includes('@') ? loginId.toLowerCase() : loginId;
    const user = mockState.users.find((item) => (item.username === id || item.email === id) && item.password === password);
    if (!user) return fail(401, 'AUTH_INVALID_CREDENTIALS');
    mockState.currentUserId = user.userId;
    saveMockState();
    return authResult(200);
  }),
  http.get(url(endpoints.accountAvailability), ({ request }) => {
    const params = new URL(request.url).searchParams;
    const field = params.get('field');
    const value = params.get('value') ?? '';
    const taken = mockState.users.some((user) =>
      field === 'NICKNAME' ? user.nickname.toLowerCase() === value.toLowerCase() : user.username === value,
    );
    return ok({ field, available: !taken });
  }),
  http.post(url(endpoints.emailVerifications), async ({ request }) => {
    const { email } = (await request.json()) as { email: string };
    const address = email.trim().toLowerCase();
    const previous = [...mockEmailVerifications.values()].filter((item) => item.email === address);
    if (previous.some((item) => Date.now() - item.issuedAt < 60_000)) return fail(429, 'RATE_LIMITED');
    for (const item of previous) item.invalidated = true;
    const id = nextMockId('verification');
    const issuedAt = Date.now();
    const expiresAt = issuedAt + 300_000;
    mockEmailVerifications.set(id, { id, email: address, issuedAt, expiresAt, invalidated: false, consumed: false });
    // 실제 auth처럼 가입 여부와 관계없이 같은 발송 응답을 준다.
    return ok({ verificationId: id, expiresAt: new Date(expiresAt).toISOString() }, 202);
  }),
  http.post(url('/api/auth/v1/email-verifications/:verificationId/confirmation'), async ({ request, params }) => {
    const { code } = (await request.json()) as { code: string };
    const record = mockEmailVerifications.get(String(params.verificationId));
    if (!record || record.invalidated || record.consumed || record.token || Date.now() >= record.expiresAt || code !== MOCK_EMAIL_CODE)
      return fail(400, 'AUTH_EMAIL_NOT_VERIFIED', [
        { field: 'code', reason: record && Date.now() >= record.expiresAt ? 'EXPIRED' : 'CODE_MISMATCH' },
      ]);
    record.token = `mock-email-proof-${record.id}`;
    return ok({ emailVerificationToken: record.token, expiresAt: new Date(record.expiresAt).toISOString() });
  }),
  http.post(url(endpoints.usernameLookups), async ({ request }) => {
    const { email, emailVerificationToken } = (await request.json()) as { email: string; emailVerificationToken: string };
    if (!mockProof(email, emailVerificationToken)) return fail(400, 'AUTH_EMAIL_NOT_VERIFIED');
    const user = mockState.users.find((item) => item.email === email);
    return user ? ok({ username: user.username }) : fail(404, 'COMMON_NOT_FOUND');
  }),
  http.post(url(endpoints.passwordResets), async ({ request }) => {
    const { email, emailVerificationToken, newPassword } = (await request.json()) as {
      email: string;
      emailVerificationToken: string;
      newPassword: string;
    };
    const proof = mockProof(email, emailVerificationToken);
    if (!proof) return fail(400, 'AUTH_EMAIL_NOT_VERIFIED');
    const user = mockState.users.find((item) => item.email === email);
    if (!user) return fail(404, 'COMMON_NOT_FOUND');
    if (!passwordSchema.safeParse(newPassword).success)
      return fail(400, 'COMMON_INVALID_INPUT', [{ field: 'newPassword', reason: 'INVALID_FORMAT' }]);
    user.password = newPassword;
    proof.consumed = true;
    mockState.currentUserId = null;
    saveMockState();
    return noContent();
  }),
  http.post(url(endpoints.users), async ({ request }) => {
    const body = (await request.json()) as { username: string; nickname: string; password: string; email: string };
    if (mockState.users.some((user) => user.email === body.email))
      return fail(409, 'AUTH_DUPLICATED_VALUE', [{ field: 'email', reason: 'DUPLICATED' }]);
    if (mockState.users.some((user) => user.username === body.username))
      return fail(409, 'AUTH_DUPLICATED_VALUE', [{ field: 'username', reason: 'DUPLICATED' }]);
    if (mockState.users.some((user) => user.nickname.toLowerCase() === body.nickname.toLowerCase()))
      return fail(409, 'AUTH_DUPLICATED_VALUE', [{ field: 'nickname', reason: 'DUPLICATED' }]);
    const userId = nextMockId('user');
    mockState.users.push({ userId, username: body.username, nickname: body.nickname, email: body.email, password: body.password });
    mockState.currentUserId = userId;
    saveMockState();
    return authResult(201);
  }),
  http.post(url(endpoints.ssoSignup), async ({ request }) => {
    if (!mockState.socialSignup) return fail(401, 'AUTH_UNAUTHORIZED');
    const { nickname } = (await request.json()) as { nickname: string };
    if (mockState.users.some((user) => user.nickname.toLowerCase() === nickname.toLowerCase()))
      return fail(409, 'AUTH_DUPLICATED_VALUE', [{ field: 'nickname', reason: 'DUPLICATE' }]);
    const userId = nextMockId('user');
    mockState.users.push({ userId, username: null, nickname, email: mockState.socialSignup.email, password: '' });
    mockState.socialSignup = null;
    mockState.currentUserId = userId;
    saveMockState();
    return authResult(201);
  }),
  http.get(url(endpoints.me), ({ request }) => {
    const { denied } = memberOnly(request);
    if (denied) return denied;
    return ok({ user: publicUser() });
  }),
  http.patch(url(endpoints.me), async ({ request }) => {
    const { denied } = memberOnly(request);
    if (denied) return denied;
    const { nickname } = (await request.json()) as { nickname: string };
    const user = currentUser();
    const taken = mockState.users.some((item) => item !== user && item.nickname.toLowerCase() === nickname.toLowerCase());
    if (taken) return fail(409, 'USER_NICKNAME_DUPLICATED');
    if (user) user.nickname = nickname;
    saveMockState();
    return ok({ user: publicUser() });
  }),
  http.delete(url(endpoints.me), async ({ request }) => {
    const { owner, denied } = memberOnly(request);
    if (denied) return denied;
    const body = (await request.json()) as { email: string; password: string };
    const user = currentUser();
    // 소셜 계정(username이 없음)은 비밀번호가 없어서 다시 확인하지 않는다
    const details = user?.username === null ? [] : (['email', 'password'] as const).filter((field) => body[field] !== user?.[field]);
    if (details.length > 0)
      return fail(
        400,
        'COMMON_INVALID_INPUT',
        details.map((field) => ({ field, reason: 'MISMATCH' })),
      );
    mockState.users = mockState.users.filter((user) => user.userId !== owner);
    mockState.conversations = mockState.conversations.filter((item) => item.owner !== owner);
    delete mockState.customPersonas[owner];
    delete mockState.recentSearches[owner];
    mockState.currentUserId = null;
    saveMockState();
    return noContent();
  }),
  http.get(url(endpoints.terms), () => ok({ items: terms })),
  http.get(url(endpoints.termChanges), () => ok({ items: [] })),
];

function searchHits(query: string, type: string): SearchHit[] {
  const needle = query.toLowerCase();
  const searchableContents = needle ? [...contents, ...editorialContents] : contents;
  const found: SearchHit[] = searchableContents
    .filter((content) => content.title.toLowerCase().includes(needle))
    .map((content): SearchHit => ({ type: 'CONTENT', id: content.contentId, title: content.title }));
  const people = contents.flatMap((content) => [
    ...content.cast.map((person) => ({ person, type: 'ACTOR' as const })),
    ...content.directors.map((person) => ({ person, type: 'DIRECTOR' as const })),
  ]);
  for (const { person, type } of people) {
    if (!person.name.includes(query)) continue;
    if (!found.some((hit) => hit.id === person.personId)) found.push({ type, id: person.personId, name: person.name });
  }
  return type === 'all' ? found : found.filter((hit) => hit.type === type.toUpperCase());
}

const SEARCH_PAGE = 2;

function ratingContent(contentId: string): RatingContent | undefined {
  const item = contents.find((content) => content.contentId === contentId);
  if (!item) return undefined;
  return { title: item.title, posterUrl: item.posterUrl, releaseDate: item.releaseYear ? `${item.releaseYear}-01-01` : null };
}

const ratingHandlers: HttpHandler[] = [
  http.get(url(endpoints.ratingEligibleContents), ({ request }) => {
    const { owner, denied } = memberOnly(request);
    if (denied) return denied;
    const { searchParams } = new URL(request.url);
    const start = Number(searchParams.get('cursor') ?? 0);
    if (!Number.isSafeInteger(start) || start < 0) return fail(400, 'COMMON_INVALID_INPUT');
    const clicks = Object.entries(mockState.ratingClicks[owner] ?? {}).sort(
      ([leftId, left], [rightId, right]) => right.localeCompare(left) || leftId.localeCompare(rightId),
    );
    const items = clicks.slice(start, start + 20).flatMap(([contentId, firstClickedAt]) => {
      const content = ratingContent(contentId);
      return content && !mockState.ratings[owner]?.[contentId] ? [{ contentId, firstClickedAt, content }] : [];
    });
    return ok({ items, nextCursor: clicks.length > start + 20 ? String(start + 20) : null });
  }),
  http.get(url(endpoints.ratings), ({ request }) => {
    const { owner, denied } = memberOnly(request);
    if (denied) return denied;
    const { searchParams } = new URL(request.url);
    const page = Number(searchParams.get('page') ?? 1);
    const sort = searchParams.get('sort') ?? 'created-desc';
    const pageSize = 5;
    const ratings = Object.values(mockState.ratings[owner] ?? {}).flatMap((rating) => {
      const content = ratingContent(rating.contentId);
      return content ? [{ ...rating, content }] : [];
    });
    ratings.sort((left, right) => {
      const primary =
        sort === 'rating-desc'
          ? right.rating - left.rating
          : sort === 'rating-asc'
            ? left.rating - right.rating
            : sort === 'release-desc'
              ? (right.content.releaseDate ?? '').localeCompare(left.content.releaseDate ?? '')
              : 0;
      return primary || right.createdAt.localeCompare(left.createdAt) || left.contentId.localeCompare(right.contentId);
    });
    return ok({ items: ratings.slice((page - 1) * pageSize, page * pageSize), page, pageSize, totalCount: ratings.length });
  }),
  http.put(url('/api/content/v1/contents/:contentId/my-rating'), async ({ request, params }) => {
    const { owner, denied } = memberOnly(request);
    if (denied) return denied;
    const contentId = String(params.contentId);
    if (!ratingContent(contentId)) return fail(404, 'COMMON_NOT_FOUND');
    const { rating, reviewText } = (await request.json()) as { rating: number; reviewText?: string | null };
    if (typeof rating !== 'number' || !Number.isInteger(rating * 2) || rating < 0.5 || rating > 5) return fail(400, 'COMMON_INVALID_INPUT');
    const ratings = (mockState.ratings[owner] ??= {});
    const previous = ratings[contentId];
    if (!previous && !mockState.ratingClicks[owner]?.[contentId]) return fail(403, 'CONTENT_RATING_NOT_ELIGIBLE');
    const text = reviewText === undefined ? (previous?.reviewText ?? null) : reviewText;
    if (previous && previous.rating === rating && previous.reviewText === text) return ok(previous);
    const updatedAt = now();
    const saved = { contentId, rating, reviewText: text, createdAt: previous?.createdAt ?? updatedAt, updatedAt };
    ratings[contentId] = saved;
    saveMockState();
    return ok(saved);
  }),
];

const contentHandlers: HttpHandler[] = [
  http.get(url(endpoints.catalogs), () => ok(catalogs)),
  // 가짜 데이터에는 비슷한 작품이 없다. 화면은 구역을 숨긴다
  http.get(url('/api/content/v1/contents/:contentId/similar'), () => ok({ items: [] })),
  http.get(url('/api/content/v1/contents/:contentId'), ({ params }) => {
    const content = [...contents, ...editorialContents].find((item) => item.contentId === params.contentId);
    return content ? ok({ content: detailOf(content) }) : fail(404, 'COMMON_NOT_FOUND');
  }),
  http.get(url(endpoints.search), ({ request }) => {
    const params = new URL(request.url).searchParams;
    const hits = searchHits(params.get('q') ?? '', params.get('type') ?? 'all');
    const start = Number(params.get('cursor') ?? 0);
    const end = start + SEARCH_PAGE;
    return ok({ items: hits.slice(start, end), nextCursor: end < hits.length ? String(end) : null });
  }),
  http.get(url(endpoints.popularSearches), () =>
    ok({
      items: contents
        .slice(0, 6)
        .map((content, index) => ({ rank: index + 1, query: content.title, change: (['UP', 'SAME', 'NEW', 'DOWN'] as const)[index % 4] })),
      updatedAt: '2026-11-04T00:00:00+09:00',
    }),
  ),
  http.get(url(endpoints.topContents), () =>
    ok({ items: contents.slice(0, 10).map((content, index) => ({ rank: index + 1, content: summaryOf(detailOf(content)) })) }),
  ),
  http.get(url('/api/content/v1/people/:personId/contents'), ({ params }) => {
    const items = contents.filter((content) =>
      [...content.cast, ...content.directors].some((person) => person.personId === params.personId),
    );
    return ok({ items: items.map(summaryOf), nextCursor: null });
  }),
  http.get(url(endpoints.recentSearches), ({ request }) => {
    const { owner, denied } = memberOnly(request);
    if (denied) return denied;
    return ok({ items: mockState.recentSearches[owner] ?? [] });
  }),
  http.post(url(endpoints.recentSearches), async ({ request }) => {
    const { owner, denied } = memberOnly(request);
    if (denied) return denied;
    const { query } = (await request.json()) as { query: string };
    const others = (mockState.recentSearches[owner] ?? []).filter((item) => item.query !== query);
    mockState.recentSearches[owner] = [{ recentSearchId: nextMockId('recent'), query, searchedAt: now() }, ...others].slice(0, 3);
    saveMockState();
    return ok({ items: mockState.recentSearches[owner] });
  }),
  http.delete(url('/api/content/v1/users/me/recent-searches/:recentSearchId'), ({ request, params }) => {
    const { owner, denied } = memberOnly(request);
    if (denied) return denied;
    mockState.recentSearches[owner] = (mockState.recentSearches[owner] ?? []).filter(
      (item) => item.recentSearchId !== params.recentSearchId,
    );
    saveMockState();
    return noContent();
  }),
  http.delete(url(endpoints.recentSearches), ({ request }) => {
    const { owner, denied } = memberOnly(request);
    if (denied) return denied;
    mockState.recentSearches[owner] = [];
    saveMockState();
    return noContent();
  }),
];

export const appHandlers: HttpHandler[] = [
  ...authHandlers,
  ...personaHandlers,
  ...chatHandlers,
  ...ratingHandlers,
  ...contentHandlers,
  ...handlers,
];
