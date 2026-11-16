import type { Meta, StoryObj } from '@storybook/react-vite';
import { RecCard } from './RecCard';

const meta = {
  title: 'Organisms/RecCard',
  component: RecCard,
  args: {
    title: '오늘도 한 끼',
    rating: '4.3',
    meta: '예능 · 1회 28분',
    plot: '출연자들이 동네 식당을 돌며 편하게 대화를 나누는 토크 예능.',
    reason: '한 회가 식사 시간에 딱 맞아요',
    services: ['netflix'],
    reaction: '틀어놓고 밥 먹기 제일 좋은 텐션',
    onDismiss: () => {},
  },
} satisfies Meta<typeof RecCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma 7:3526 Rec Card · 단일 추천 */
export const Default: Story = {};
/** Figma 7:3496 Rec Card · 추천 결과 */
export const Result: Story = { args: { variant: 'result' } };
export const NoReaction: Story = { args: { reaction: null } };
export const NoRating: Story = { args: { rating: null } };
export const NoDismiss: Story = { args: { onDismiss: undefined } };
export const WatchBusy: Story = { args: { watchBusy: true } };
export const WatchUnavailable: Story = { args: { watchUnavailable: true } };

export const AllVariants: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 24 }}>
      <RecCard {...args} variant="result" />
      <RecCard {...args} variant="single" />
      <RecCard {...args} variant="single" reaction={null} rating={null} onDismiss={undefined} />
      <RecCard {...args} variant="single" watchUnavailable />
    </div>
  ),
};
