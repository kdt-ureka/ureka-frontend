import type { Meta, StoryObj } from '@storybook/react-vite';
import type { Persona } from '@/app/api/contract';
import { seedUser } from '@/mocks/data';
import { mockState } from '@/mocks/state';
import { PageStory } from './PageStory';

const OWNER = seedUser.userId;

const customPersona: Persona = {
  personaId: 'custom-1',
  type: 'CUSTOM',
  name: '나의 렉캉이',
  description: '내 취향을 기억하는 AI 페르소나',
  preferences: { genreIds: ['genre-romance', 'genre-comedy', 'genre-thriller'], ottProviderIds: ['netflix'], eraIds: ['era-2020'] },
};

const withPersona = () => {
  mockState.customPersonas[OWNER] = structuredClone(customPersona);
};

const meta = {
  title: 'Pages',
  component: PageStory,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PageStory>;

export default meta;
type Story = StoryObj<typeof meta>;

// AI 추천 진입(/persona)은 선택 화면 없이 바로 넘어간다(#54). 세 갈래를 각각 보여 준다
export const AI추천_비회원_로그인안내: Story = { args: { path: '/persona', heading: '반가워요, 오늘 뭘 볼지, 바로 골라드릴게요!' } };
export const AI추천_회원_페르소나없음_만들기: Story = { args: { path: '/persona', heading: '오늘의 컨텐츠 한 편,\n어디서 찾아볼까요?', member: true } };
export const AI추천_회원_페르소나있음_채팅: Story = { args: { path: '/persona', heading: '나의 렉캉이', member: true, seed: withPersona } };
export const 관리자_감지알림: Story = { args: { path: '/admin/alerts', heading: '감지 알림', member: true } };
export const 관리자_장애목록: Story = { args: { path: '/admin/incidents', heading: '장애 관리', member: true } };
export const 관리자_장애상세: Story = { args: { path: '/admin/incidents/incident-1', heading: '추천 일부 요청 실패', member: true } };
