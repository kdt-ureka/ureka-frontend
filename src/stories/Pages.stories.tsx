import type { Meta, StoryObj } from '@storybook/react-vite';
import type { Message, Persona, RecommendationResult } from '@/app/api/contract';
import { setupStore } from '@/features/persona/setupStore';
import { contents, seedUser } from '@/mocks/data';
import { mockState } from '@/mocks/state';
import { PageStory } from './PageStory';

const OWNER = seedUser.userId;
const AT = '2026-11-04T21:00:00+09:00';

const customPersona: Persona = {
  personaId: 'custom-1',
  type: 'CUSTOM',
  name: '나의 렉캉이',
  description: '내 취향을 기억하는 AI 페르소나',
  preferences: { genreIds: ['genre-romance', 'genre-comedy', 'genre-thriller'], ottProviderIds: ['netflix'], eraIds: ['era-2020'] },
};

const recommendation: RecommendationResult = {
  recommendationId: 'story-recommendation',
  personaId: customPersona.personaId,
  shortage: false,
  aiGenerated: true,
  createdAt: AT,
  items: contents.slice(0, 3).map(({ externalRating, watchProviders, ...content }) => ({
    content,
    reason: `${content.title}은 지금 요청한 분위기에 잘 맞아요.`,
    watchProviders,
    externalRating,
  })),
};

const message = (messageId: string, role: Message['role'], text: string, result: RecommendationResult | null = null): Message => ({
  messageId,
  role,
  text,
  status: 'COMPLETED',
  recommendation: result,
  createdAt: AT,
});

const withPersona = () => {
  mockState.customPersonas[OWNER] = structuredClone(customPersona);
};

const withConversation = () => {
  withPersona();
  mockState.conversations.push({
    conversationId: 'story-conversation',
    personaId: customPersona.personaId,
    personaType: 'CUSTOM',
    lastMessageAt: AT,
    updatedAt: AT,
    owner: OWNER,
    messages: [
      message('m1', 'USER', '퇴근하고 가볍게 볼 거 추천해 줘'),
      message('m2', 'ASSISTANT', '이런 작품은 어떠세요?', recommendation),
    ],
  });
};

const meta = {
  title: 'Pages',
  component: PageStory,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PageStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const 홈: Story = { args: { path: '/', heading: '오늘 뭐 볼지, 고르기 어렵다면' } };
export const 로그인: Story = { args: { path: '/login?mode=password', heading: '로그인' } };
export const 회원가입: Story = { args: { path: '/signup', heading: '이메일 가입하기' } };
// AI 추천 진입(/persona)은 선택 화면 없이 바로 넘어간다(#54). 세 갈래를 각각 보여 준다
export const AI추천_비회원_로그인안내: Story = { args: { path: '/persona', heading: '시작하기' } };
export const AI추천_회원_페르소나없음_만들기: Story = { args: { path: '/persona', heading: 'AI페르소나 시작하기', member: true } };
export const AI추천_회원_페르소나있음_채팅: Story = { args: { path: '/persona', heading: '나의 렉캉이', member: true, seed: withPersona } };
export const 페르소나_만들기_OTT: Story = { args: { path: '/persona/setup/ott', heading: 'AI페르소나 시작하기', member: true } };
export const 페르소나_만들기_장르: Story = {
  args: {
    path: '/persona/setup/genres',
    heading: '즐겨 보는 콘텐츠를\n알려주세요',
    member: true,
    seed: () => setupStore.setState({ ottConfirmed: true }),
  },
};
export const 페르소나_관리: Story = { args: { path: '/persona/manage', heading: '페르소나 관리', member: true, seed: withPersona } };
export const 채팅_시작: Story = { args: { path: '/chat/custom-1', heading: '나의 렉캉이', member: true, seed: withPersona } };
export const 채팅_대화중: Story = { args: { path: '/chat/custom-1', heading: '나의 렉캉이', member: true, seed: withConversation } };
export const 채팅_한도초과: Story = {
  args: {
    path: '/chat/custom-1',
    heading: '나의 렉캉이',
    member: true,
    seed: () => {
      withPersona();
      mockState.quotaUsed[OWNER] = 999;
    },
  },
};
export const 검색: Story = { args: { path: '/search', heading: '검색' } };
export const 검색_결과: Story = { args: { path: '/search/results?q=데드라인', heading: '검색 결과' } };
export const 인물_작품: Story = { args: { path: '/people/person-kim?name=김하늘', heading: '김하늘' } };
export const 작품_상세: Story = { args: { path: '/contents/content-1', heading: '동네 한 바퀴 식당' } };
export const 마이페이지: Story = { args: { path: '/mypage', heading: '마이페이지', member: true, seed: withPersona } };
export const 관리자_감지알림: Story = { args: { path: '/admin/alerts', heading: '감지 알림', member: true } };
export const 관리자_장애목록: Story = { args: { path: '/admin/incidents', heading: '장애 관리', member: true } };
export const 관리자_장애상세: Story = { args: { path: '/admin/incidents/incident-1', heading: '추천 일부 요청 실패', member: true } };
