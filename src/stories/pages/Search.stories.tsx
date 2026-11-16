import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent, within } from 'storybook/test';
import { ASK_HELPER_LABEL } from '@/features/search/AskHelper';
import { seedRecentSearches } from '@/mocks/scenarios/search';
import { PageStory } from '../PageStory';

/** Figma 「5. 검색 (작품검색)」 섹션(2426:27239)의 프레임마다 하나씩 */
const meta = {
  title: 'Pages/검색·작품',
  component: PageStory,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PageStory>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 검색 실패 화면에서 탭을 고른다. Figma 탭(인기·영화·시리즈·인물)은 API 유형(전체·작품·배우·감독)으로 대신한다 */
const pickTab =
  (name: string): Story['play'] =>
  async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('tab', { name }));
  };

const MISSING = '/search/results?q=없는작품';

export const SEARCH_001_기본: Story = {
  args: { path: '/search', heading: '검색', member: true, seed: seedRecentSearches },
};

export const SEARCH_001_챗봇선택후: Story = {
  args: { path: '/search', heading: '검색', member: true, seed: seedRecentSearches },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: ASK_HELPER_LABEL }));
  },
};

export const SEARCH_002_기본: Story = {
  args: { path: '/search/results?q=한', heading: '검색 결과', member: true, seed: seedRecentSearches },
};

export const SEARCH_002_검색실패_인기: Story = {
  args: { path: MISSING, heading: '검색 결과', member: true, seed: seedRecentSearches },
};

export const SEARCH_002_검색실패_영화: Story = {
  args: { path: MISSING, heading: '검색 결과', member: true, seed: seedRecentSearches },
  play: pickTab('작품'),
};

/** API에 영화·시리즈 구분이 없어 ‘영화’와 같은 ‘작품’ 탭으로 보여 준다 */
export const SEARCH_002_검색실패_시리즈: Story = {
  args: { path: MISSING, heading: '검색 결과', member: true, seed: seedRecentSearches },
  play: pickTab('작품'),
};

export const SEARCH_002_검색실패_인물: Story = {
  args: { path: MISSING, heading: '검색 결과', member: true, seed: seedRecentSearches },
  play: pickTab('배우'),
};

export const CONTENT_001_기본: Story = { args: { path: '/contents/content-1', heading: '동네 한 바퀴 식당' } };

/** Figma 프레임은 없지만 검색 결과의 인물에서 들어가는 화면 */
export const 인물_작품: Story = { args: { path: '/people/person-kim?name=김하늘', heading: '김하늘' } };
