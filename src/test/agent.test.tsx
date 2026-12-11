import { act, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import type { RecommendationItem } from '@/app/api/contract';
import { noticeStore } from '@/app/notice';
import { dismissAgent, offerAgent, showAgentResult } from '@/features/agent/agentStore';
import { asMember, renderApp, setupAppServer } from './app-helpers';

setupAppServer();
beforeEach(() => dismissAgent());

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

async function memberHome() {
  asMember();
  const view = renderApp('/');
  await screen.findByRole('heading', { level: 1 });
  return view;
}

it('추천하기 판단이면 말풍선을 띄우고, 지금은 괜찮아요를 누르면 발견 안내로 바뀐다 (#131)', async () => {
  const { user, router } = await memberHome();
  act(() => offerAgent(thriller));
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
  act(() => offerAgent(thriller));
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

it('같이 골라보기 API가 정해지기 전에는 추천을 불러오지 못했다고 안내한다 (#131)', async () => {
  const { user } = await memberHome();
  act(() => offerAgent(thriller));
  await user.click(await screen.findByRole('button', { name: '같이 골라보기' }));
  expect(await screen.findByRole('dialog', { name: '추천을 불러오지 못했어요' })).toBeInTheDocument();
});
