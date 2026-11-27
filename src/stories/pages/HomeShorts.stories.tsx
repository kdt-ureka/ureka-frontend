import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { seedActivity } from '@/mocks/scenarios/eval-mypage';
import { PageStory } from '../PageStory';

/** Figma 화면 파일 · ① 메인 홈 · 네비게이션_2(2426:28609), 6. 숏츠_2(2426:27851) */
const meta = {
  title: 'Pages/홈·숏츠',
  component: PageStory,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PageStory>;

export default meta;
type Story = StoryObj<typeof meta>;

const HOME = '오늘 뭐 볼지, 고르기 어렵다면';

/** 홈 기본 · 비회원. 시청 확인 배너가 없다 */
export const HOME_001_비회원: Story = {
  args: { path: '/', heading: HOME },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const hero = await canvas.findByRole('region', { name: HOME });
    const video = within(hero).getByLabelText('AI 페르소나가 상황에 맞는 작품을 추천하는 과정 시연');
    await expect(video).not.toHaveAttribute('controls');

    const recommendations = canvas.getByRole('region', { name: '에디터의 모먼트' });
    await expect(within(recommendations).getAllByRole('link')).toHaveLength(3);
  },
};

/** HOME-001 · 회원 · 평가 요청 배너. 보러 가기를 누른 작품(어제 ‘출근은 내일’)이 있을 때만 보인다 */
export const HOME_001_회원_시청확인배너: Story = { args: { path: '/', heading: HOME, member: true, seed: seedActivity } };

/**
 * EVAL-001 · 메인 홈 · 평가 요청 토스트. Figma 프레임에는 토스트 레이어가 없고 배너 없는 회원 홈만 있어서,
 * 시청 확인 배너를 닫은 회원 홈으로 보여 준다.
 */
export const EVAL_001_메인홈: Story = {
  args: { path: '/', heading: HOME, member: true, seed: seedActivity },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const banner = await canvas.findByRole('region', { name: '시청 확인' }, { timeout: 4000 });
    await expect(banner).toHaveTextContent('출근은 내일');
    // 닫으면 그 작품은 평가 대기에 남기고 다음으로 최근에 본 작품을 묻는다
    await userEvent.click(within(banner).getByRole('button', { name: '닫기' }));
    await expect(await canvas.findByRole('region', { name: '시청 확인' })).toHaveTextContent('오징어 게임');
  },
};

/** SHORTS-001 · 기본 (줄거리 2줄 + 더 보기) */
export const SHORTS_001_기본: Story = { args: { path: '/shorts', heading: '숏츠', member: true } };

/** SHORTS-002 · 기본 (줄거리 펼침 + 접기) */
export const SHORTS_002_줄거리펼침: Story = {
  args: { path: '/shorts', heading: '숏츠', member: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: '더 보기' }, { timeout: 4000 }));
    await expect(canvas.getByRole('button', { name: '접기' })).toHaveAttribute('aria-expanded', 'true');
  },
};
