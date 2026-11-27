import type { Meta, StoryObj } from '@storybook/react-vite';
import { userEvent, within } from 'storybook/test';
import { eraPicked, genresDone, genresPicked, ottDone, ottPicked, withCustomPersona } from '@/mocks/scenarios/persona';
import { PageStory } from '../PageStory';

// Figma 「④ 커스텀 AI 페르소나」 섹션의 REC_SETUP 프레임 하나에 스토리 하나
const meta = {
  title: 'Pages/AI 페르소나 만들기',
  component: PageStory,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PageStory>;

export default meta;
type Story = StoryObj<typeof meta>;

/** REC_SETUP-001 · 선택 전 */
export const REC_SETUP_001_선택전: Story = {
  args: { path: '/persona/setup/ott', heading: 'AI페르소나 시작하기', member: true },
};

/** REC_SETUP-001 · 선택 후 */
export const REC_SETUP_001_선택후: Story = {
  args: { path: '/persona/setup/ott', heading: 'AI페르소나 시작하기', member: true, seed: ottPicked },
};

export const REC_SETUP_001_이용중인_OTT_없음: Story = {
  args: { path: '/persona/setup/ott', heading: 'AI페르소나 시작하기', member: true, seed: ottPicked },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const noOtt = await canvas.findByRole('button', { name: '이용중인 OTT가 없어요' });
    await userEvent.click(noOtt);
    noOtt.blur();
  },
};

/** REC_SETUP-002 · 선택 전 */
export const REC_SETUP_002_선택전: Story = {
  args: { path: '/persona/setup/genres', heading: '즐겨 보는 콘텐츠를\n알려주세요', member: true, seed: ottDone },
};

/** REC_SETUP-002 · 선택 후. 한 번에 한 목록만 펼쳐지므로 영화·드라마를 눌러 연다 */
export const REC_SETUP_002_선택후: Story = {
  args: { path: '/persona/setup/genres', heading: '즐겨 보는 콘텐츠를\n알려주세요', member: true, seed: genresPicked },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const header = await canvas.findByRole('button', { name: /^영화·드라마/ }, { timeout: 4000 });
    await userEvent.click(header);
    // Figma 프레임처럼 보이도록 클릭으로 생긴 포커스 테두리는 지운다
    header.blur();
  },
};

export const REC_SETUP_002_전체_장르_선택: Story = {
  args: { path: '/persona/setup/genres', heading: '즐겨 보는 콘텐츠를\n알려주세요', member: true, seed: ottDone },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const selectAll = await canvas.findByRole('button', { name: '다 좋아해요' });
    await userEvent.click(selectAll);
    selectAll.blur();
  },
};

/** REC_SETUP-005 · 선택 전 (003·004는 Figma에 없다) */
export const REC_SETUP_005_선택전: Story = {
  args: { path: '/persona/setup/era', heading: '조금만 더\n알려주세요', member: true, seed: genresDone },
};

/** REC_SETUP-005 · 선택 후 */
export const REC_SETUP_005_선택후: Story = {
  args: { path: '/persona/setup/era', heading: '조금만 더\n알려주세요', member: true, seed: eraPicked },
};

/** REC_SETUP-006 · 기본. 페르소나를 만든 직후 */
export const REC_SETUP_006_기본: Story = {
  args: { path: '/persona/setup/done', heading: '규 AI 페르소나가 생성되었어요', member: true, seed: withCustomPersona },
};

/** 페르소나 관리. Figma 프레임은 없다 */
export const 페르소나_관리: Story = {
  args: { path: '/persona/manage', heading: '페르소나 관리', member: true, seed: withCustomPersona },
};
