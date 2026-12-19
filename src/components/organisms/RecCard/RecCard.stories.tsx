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
    stillSrc: '/assets/figma/home/poster-1.webp',
    onDismiss: () => {},
  },
} satisfies Meta<typeof RecCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma REC-001 채팅 추천 카드(4778:18997) */
export const Default: Story = {};
/** 줄거리가 두 줄을 넘으면 ‘더보기’로 펼친다 */
export const LongPlot: Story = {
  args: { plot: '부패한 마약단속국 요원에게 가족을 잃은 12살 마틸다는 옆집에 사는 킬러 레옹에게 도움을 청하고, 두 사람은 함께 복수를 준비한다.' },
};
export const NoRating: Story = { args: { rating: null } };
export const NoDismiss: Story = { args: { onDismiss: undefined } };
export const WatchBusy: Story = { args: { watchBusy: true } };
export const WatchUnavailable: Story = { args: { watchUnavailable: true } };

export const AllVariants: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 16 }}>
      <RecCard {...args} />
      <RecCard {...args} rating={null} onDismiss={undefined} />
      <RecCard {...args} watchUnavailable />
    </div>
  ),
};
