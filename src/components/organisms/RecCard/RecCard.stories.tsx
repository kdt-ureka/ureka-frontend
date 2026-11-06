import type { Meta, StoryObj } from '@storybook/react-vite';
import { RecCard } from './RecCard';

const meta = {
  title: 'Organisms/RecCard',
  component: RecCard,
  args: {
    title: '출근은 내일',
    rating: '4.2',
    meta: '예능 · 1회 28분',
    plot: '출연자들이 동네 식당을 돌며 편하게 대화를 나누는 토크쇼.',
    reason: '한 회가 식사 시간에 딱 맞아요',
    services: ['netflix', 'tving'],
    onDismiss: () => {},
  },
} satisfies Meta<typeof RecCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Result: Story = { args: { variant: 'result', reaction: '틀어놓고 밥 먹기 제일 좋은 텐션' } };
export const NoDismiss: Story = { args: { onDismiss: undefined } };
export const WatchBusy: Story = { args: { watchBusy: true } };
export const WatchUnavailable: Story = { args: { watchUnavailable: true } };
