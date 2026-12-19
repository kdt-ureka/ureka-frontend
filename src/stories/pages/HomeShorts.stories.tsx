import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { PageStory } from '../PageStory';

/** Figma 화면 파일 · ① 메인 홈 · 네비게이션_2(2426:28609), 6. 숏츠_2(2426:27851) */
const meta = {
  title: 'Pages/홈·숏츠',
  component: PageStory,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PageStory>;

export default meta;
type Story = StoryObj<typeof meta>;

const HOME = '오늘 뭘 볼지 고민된다면, 골라드릴게요.';

/** 홈 기본 · 비회원 추천 입력 */
export const HOME_001_비회원: Story = {
  args: { path: '/', heading: HOME },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const hero = await canvas.findByRole('region', { name: HOME });
    await expect(within(hero).getByRole('textbox', { name: '추천받고 싶은 내용' })).toBeVisible();
    await expect(within(hero).getByRole('button', { name: '추천받기' })).toBeVisible();

    const recommendations = canvas.getByRole('region', { name: '에디터의 발견' });
    await expect(within(recommendations).getByRole('button', { name: '다음 에디터 추천' })).toBeVisible();
  },
};

/** HOME-001 · 회원 홈 */
export const HOME_001_회원: Story = { args: { path: '/', heading: HOME, member: true } };

/** 회원 홈에서 평가 메뉴를 연다. */
export const HOME_001_평가메뉴진입: Story = {
  args: { path: '/', heading: HOME, member: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const menu = await canvas.findByRole('navigation', { name: '주 메뉴' });
    await userEvent.click(within(menu).getByRole('button', { name: '평가' }));
    await expect(await canvas.findByRole('heading', { name: '평가', level: 1 })).toBeVisible();
  },
};

/** SHORTS-001 · 기본 (줄거리 2줄 + 더 보기) */
export const SHORTS_001_기본: Story = { args: { path: '/discover', heading: '취향의 발견', member: true } };

/** SHORTS-002 · 에디터 아티클 모음 (PD 이슈 #111) */
export const SHORTS_002_에디터아티클: Story = { args: { path: '/discover/articles', heading: '에디터의 발견', member: true } };

/** SHORTS-002 · 기본 (줄거리 펼침 + 접기) */
export const SHORTS_002_줄거리펼침: Story = {
  args: { path: '/discover', heading: '취향의 발견', member: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: '더 보기' }, { timeout: 4000 }));
    await expect(canvas.getByRole('button', { name: '접기' })).toHaveAttribute('aria-expanded', 'true');
  },
};
