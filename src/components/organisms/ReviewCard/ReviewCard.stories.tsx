import type { Meta, StoryObj } from '@storybook/react-vite';
import { ReviewCard } from './ReviewCard';

const meta = {
  title: 'Organisms/ReviewCard',
  component: ReviewCard,
  args: { author: '밥친구', score: '4.5', date: '2주 전', body: '틀어놓고 밥 먹기 제일 좋은 텐션.', likes: 24 },
} satisfies Meta<typeof ReviewCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const List: Story = { args: { layout: 'list' } };
