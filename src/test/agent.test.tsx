import { act, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { RecommendationItem } from '@/app/api/contract';
import { endpoints } from '@/app/api/contract';
import { noticeStore } from '@/app/notice';
import { dismissAgent, offerAgent, showAgentResult } from '@/features/agent/agentStore';
import { requestAgentJudgment } from '@/features/agent/api';
import { AGENT_DWELL_MS, recordSearch, recordWatch, resetVisit, visitRecord } from '@/features/agent/visit';
import { asMember, renderApp, server, setupAppServer } from './app-helpers';
import { fail, ok } from './http-helpers';

setupAppServer();
beforeEach(() => dismissAgent());
afterEach(() => vi.restoreAllMocks());

const item = (title: string): RecommendationItem => ({
  content: {
    contentId: `id-${title}`,
    title,
    releaseYear: 1994,
    contentTypeId: 'movie',
    genreIds: [],
    runtimeMinutes: 110,
    description: `${title} 줄거리`,
    posterUrl: null,
  },
  reason: `${title}을 고른 이유`,
  watchProviders: [],
  externalRating: null,
});
const thriller = { type: 'GENRE', name: '스릴러' } as const;
const offer = { offerId: 'offer-1', expiresAt: '2026-12-11T10:15:00+09:00', keyword: thriller };

async function memberHome() {
  asMember();
  const view = renderApp('/');
  await screen.findByRole('heading', { level: 1 });
  return view;
}

it('추천하기 판단이면 말풍선을 띄우고, 지금은 괜찮아요를 누르면 발견 안내로 바뀐다 (#131)', async () => {
  const { user, router } = await memberHome();
  act(() => offerAgent(offer));
  const agent = await screen.findByRole('complementary', { name: '유레카 에이전트' });
  expect(within(agent).getByText('아직 못 골랐다면 도와드릴게요!')).toBeInTheDocument();
  await user.click(within(agent).getByRole('button', { name: '지금은 괜찮아요' }));
  expect(within(agent).getByText('컨텐츠를 더 다양하게 발견해보세요!')).toBeInTheDocument();
  await user.click(within(agent).getByRole('button', { name: '발견하러 가기' }));
  await waitFor(() => expect(router.state.location.pathname).toBe('/discover'));
  expect(screen.queryByRole('complementary', { name: '유레카 에이전트' })).not.toBeInTheDocument();
});

it('X를 누르면 에이전트가 사라진다 (#131)', async () => {
  const { user } = await memberHome();
  act(() => offerAgent(offer));
  await user.click(await screen.findByRole('button', { name: '에이전트 닫기' }));
  expect(screen.queryByRole('complementary', { name: '유레카 에이전트' })).not.toBeInTheDocument();
});

it('결과 3편은 가장 잘 맞는 작품을 가운데에 두고 줄거리 없이 추천 근거만 보여 준다 (#131)', async () => {
  const { user, router } = await memberHome();
  act(() => showAgentResult(thriller, { status: 'done', conversationId: 'agent-1', items: [item('첫째'), item('둘째'), item('셋째')] }));
  const dialog = await screen.findByRole('dialog', { name: '오늘 스릴러는 어떠신가요?' });
  const cards = within(dialog).getAllByRole('article');
  expect(cards.map((card) => card.getAttribute('aria-label'))).toEqual(['둘째', '첫째', '셋째']);
  expect(within(dialog).getAllByText('이 작품이 가장 잘 맞으실것 같아요!')).toHaveLength(1);
  expect(within(dialog).getByText('첫째을 고른 이유')).toBeInTheDocument();
  expect(within(dialog).queryByText('첫째 줄거리')).not.toBeInTheDocument();
  // 대화 화면은 페르소나가 없으면 설정으로 다시 보내므로, 들른 주소로 확인한다
  const visited: string[] = [];
  router.subscribe((state) => visited.push(state.location.pathname));
  await user.click(within(dialog).getByRole('button', { name: '다른 작품을 추천 받고싶어' }));
  await waitFor(() => expect(visited).toContain('/chat/conversations/agent-1'));
});

it('결과가 2편이면 부족 안내를 띄우고, 직접 발견하기는 발견 페이지로 간다 (#131)', async () => {
  const { user, router } = await memberHome();
  act(() => showAgentResult(thriller, { status: 'done', conversationId: 'agent-1', items: [item('첫째'), item('둘째')] }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getAllByRole('article').map((card) => card.getAttribute('aria-label'))).toEqual(['첫째', '둘째']);
  expect(noticeStore.getState().message).toBe('조건에 맞는 작품을 2편 찾았어요.');
  await user.click(within(dialog).getByRole('button', { name: '다른 작품을 직접 발견해볼래' }));
  await waitFor(() => expect(router.state.location.pathname).toBe('/discover'));
});

it('인물 기준이면 제목에 인물의 출연작을 넣는다 (#131)', async () => {
  await memberHome();
  act(() => showAgentResult({ type: 'PERSON', name: '강동원' }, { status: 'done', conversationId: 'a', items: [item('첫째')] }));
  expect(await screen.findByRole('dialog', { name: '오늘 강동원의 출연작은 어떠신가요?' })).toBeInTheDocument();
});

it('0편이면 작품 카드 없이 찾지 못했다는 안내를 보여 준다 (#131)', async () => {
  await memberHome();
  act(() => showAgentResult(thriller, { status: 'empty', conversationId: 'a' }));
  const dialog = await screen.findByRole('dialog', { name: '조건의 맞는 작품을 찾지 못했어요' });
  expect(within(dialog).queryByRole('article')).not.toBeInTheDocument();
});

it('같이 골라보기는 제안을 접수하고 진행 상태를 보여 준 뒤 API-CHAT-015 결과를 띄운다 (#131 · docs #186)', async () => {
  server.use(
    http.post(`*${endpoints.agentOfferChatRequests('offer-1')}`, () =>
      ok({ chatRequest: { chatRequestId: 'cr-1', conversationId: 'agent-1', status: 'PROCESSING' } }, 202),
    ),
    http.get(`*${endpoints.chatRequest('cr-1')}`, () =>
      ok({
        chatRequest: {
          chatRequestId: 'cr-1',
          conversationId: 'agent-1',
          status: 'COMPLETED',
          quotaCharged: true,
          userMessageId: null,
          assistantMessage: {
            messageId: 'm-1',
            role: 'ASSISTANT',
            status: 'COMPLETED',
            text: '조건에 맞는 작품을 골랐어요.',
            createdAt: '2026-12-11T10:00:04+09:00',
            recommendation: {
              recommendationId: 'r-1',
              personaId: 'p-1',
              items: [item('첫째')],
              shortage: true,
              aiGenerated: true,
              createdAt: '2026-12-11T10:00:04+09:00',
            },
          },
          error: null,
        },
      }),
    ),
  );
  const { user } = await memberHome();
  act(() => offerAgent(offer));
  await user.click(await screen.findByRole('button', { name: '같이 골라보기' }));
  const dialog = await screen.findByRole('dialog', { name: '오늘 스릴러는 어떠신가요?' });
  expect(within(dialog).getAllByRole('article').map((card) => card.getAttribute('aria-label'))).toEqual(['첫째']);
});

it('만료된 제안처럼 접수 전에 거절되면 추천을 불러오지 못했다고 안내한다 (#131)', async () => {
  server.use(http.post(`*${endpoints.agentOfferChatRequests('offer-1')}`, () => fail(404, 'COMMON_NOT_FOUND')));
  const { user } = await memberHome();
  act(() => offerAgent(offer));
  await user.click(await screen.findByRole('button', { name: '같이 골라보기' }));
  expect(await screen.findByRole('dialog', { name: '추천을 불러오지 못했어요' })).toBeInTheDocument();
});

it('방문 판단 응답을 제안으로 바꾸고, 개입하지 않으면 null이다 (API-CHAT-018)', async () => {
  let sent: unknown;
  server.use(
    http.post(`*${endpoints.agentJudgments}`, async ({ request }) => {
      sent = await request.json();
      return ok({ action: 'RECOMMEND', offerId: 'offer-9', expiresAt: '2026-12-11T10:15:00+09:00', keyword: { type: 'PERSON', name: '강동원' } });
    }),
  );
  await memberHome();
  const record = { visitId: 'v-1', openedContents: [], clickedPeople: [], searchCount: 0 };
  await expect(requestAgentJudgment(record)).resolves.toEqual({
    offerId: 'offer-9',
    expiresAt: '2026-12-11T10:15:00+09:00',
    keyword: { type: 'PERSON', name: '강동원' },
  });
  expect(sent).toEqual(record);
  server.use(http.post(`*${endpoints.agentJudgments}`, () => ok({ action: 'NONE' })));
  await expect(requestAgentJudgment(record)).resolves.toBeNull();
});

it('방문 기록: 작품은 연 순서대로 진입 경로와 함께, 인물은 횟수를 합쳐 마지막 클릭이 오래된 순으로, 검색은 횟수만 (#183)', async () => {
  const { router } = await memberHome();
  const before = visitRecord();
  const go = (path: string) => act(() => router.navigate(path));
  await go('/search/results?q=a');
  await go('/people/p-1?name=A');
  await go('/contents/c-1');
  await go('/search/results?q=b');
  await go('/people/p-2?name=B');
  await go('/search/results?q=b');
  await go('/people/p-1?name=A');
  await go('/search/results?q=b');
  await go('/contents/c-2');
  await go('/');
  await go('/contents/c-1');
  const record = visitRecord();
  expect(record.visitId).toBe(before.visitId);
  expect(record.searchCount - before.searchCount).toBe(4);
  expect(record.openedContents.slice(before.openedContents.length)).toEqual([
    { contentId: 'c-1', source: 'PERSON', personId: 'p-1' },
    { contentId: 'c-2', source: 'SEARCH', personId: null },
    { contentId: 'c-1', source: 'OTHER', personId: null },
  ]);
  expect(record.clickedPeople.filter((person) => person.personId.startsWith('p-'))).toEqual([
    { personId: 'p-2', count: 1 },
    { personId: 'p-1', count: 2 },
  ]);
});

it('탐색 7분이 지나면 방문 기록으로 판단을 요청하고, 추천하기면 바로 말풍선을 띄운다 (#131 팀 결정)', async () => {
  let sent: { visitId?: string } | undefined;
  server.use(
    http.post(`*${endpoints.agentJudgments}`, async ({ request }) => {
      sent = (await request.json()) as { visitId?: string };
      return ok({ action: 'RECOMMEND', offerId: 'offer-7', expiresAt: '2026-12-11T10:15:00+09:00', keyword: thriller });
    }),
  );
  resetVisit(Date.now() - AGENT_DWELL_MS - 1000, 'mock-user');
  const { visitId } = visitRecord();
  await memberHome();
  expect(await screen.findByRole('complementary', { name: '유레카 에이전트' })).toBeInTheDocument();
  expect(sent?.visitId).toBe(visitId);
});

it('보러 가기를 누른 방문은 7분이 지나도 판단을 요청하지 않는다 (#131 팀 결정)', async () => {
  let called = false;
  server.use(
    http.post(`*${endpoints.agentJudgments}`, () => {
      called = true;
      return ok({ action: 'NONE' });
    }),
  );
  resetVisit(Date.now() - AGENT_DWELL_MS - 1000, 'mock-user');
  recordWatch();
  await memberHome();
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(called).toBe(false);
  expect(screen.queryByRole('complementary', { name: '유레카 에이전트' })).not.toBeInTheDocument();
});

function watchJudgments() {
  const sent: Array<{ visitId?: string; searchCount?: number }> = [];
  server.use(
    http.post(`*${endpoints.agentJudgments}`, async ({ request }) => {
      sent.push((await request.json()) as { visitId?: string; searchCount?: number });
      return ok({ action: 'NONE' });
    }),
  );
  return sent;
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

it('7분은 로그인이 확인된 때부터 세고, 로그인 전 기록은 버린다 (#142)', async () => {
  const sent = watchJudgments();
  // 비회원으로 8분 전에 열어 검색한 방문
  resetVisit(Date.now() - AGENT_DWELL_MS - 60_000);
  recordSearch();
  const { user } = renderApp('/login');
  await user.type(await screen.findByLabelText('아이디'), 'ureka');
  await user.type(screen.getByLabelText(/비밀번호/), 'ureka12345');
  await user.click(screen.getByRole('button', { name: '로그인' }));
  await screen.findByRole('heading', { level: 1 });
  await settle();
  expect(sent).toHaveLength(0);
  expect(visitRecord().searchCount).toBe(0);
});

it('같은 회원이 새로고침하면 시작 시각과 기록을 이어서 쓴다 (#142)', async () => {
  const sent = watchJudgments();
  resetVisit(Date.now() - AGENT_DWELL_MS - 1000, 'mock-user');
  recordSearch();
  const { visitId } = visitRecord();
  await memberHome();
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]).toMatchObject({ visitId, searchCount: 1 });
});

it('다른 회원의 방문 기록은 쓰지 않고 새로 센다 (#142)', async () => {
  const sent = watchJudgments();
  resetVisit(Date.now() - AGENT_DWELL_MS - 1000, 'other-user');
  recordSearch();
  await memberHome();
  await settle();
  expect(sent).toHaveLength(0);
  expect(visitRecord().searchCount).toBe(0);
});

it('로그인하지 않으면 7분이 지나도 판단을 요청하지 않는다 (#142)', async () => {
  const sent = watchJudgments();
  resetVisit(Date.now() - AGENT_DWELL_MS - 1000);
  renderApp('/');
  await screen.findByRole('heading', { level: 1 });
  await settle();
  expect(sent).toHaveLength(0);
});

it('개발용 미리보기: ?agent=r3 으로 API 없이 결과 창을 바로 띄운다 (#131)', async () => {
  renderApp('/?agent=r3');
  const dialog = await screen.findByRole('dialog', { name: '오늘 드라마는 어떠신가요?' });
  expect(within(dialog).getAllByRole('article').map((card) => card.getAttribute('aria-label'))).toEqual(['빅 피쉬', '화양연화', '오만과 편견']);
});

it('개발용 미리보기: ?agent=offer 에서 같이 골라보기를 누르면 API 없이 3편 결과를 보여 준다 (#131)', async () => {
  const { user } = renderApp('/?agent=offer');
  await user.click(await screen.findByRole('button', { name: '같이 골라보기' }));
  expect(await screen.findByRole('dialog', { name: '오늘 드라마는 어떠신가요?' }, { timeout: 3000 })).toBeInTheDocument();
});

it('개발용 미리보기: ?agent 하나로 열고 왼쪽 아래 버튼으로 상태를 바꿔 본다 (#131)', async () => {
  const { user } = renderApp('/?agent');
  const panel = await screen.findByRole('navigation', { name: '에이전트 미리보기(개발용)' });
  expect(await screen.findByRole('button', { name: '같이 골라보기' })).toBeInTheDocument();
  await user.click(within(panel).getByRole('button', { name: '0편' }));
  expect(await screen.findByRole('dialog', { name: '조건의 맞는 작품을 찾지 못했어요' })).toBeInTheDocument();
  await user.click(within(panel).getByRole('button', { name: '인물' }));
  expect(await screen.findByRole('dialog', { name: '오늘 양조위의 출연작은 어떠신가요?' })).toBeInTheDocument();
});
