import type { Meta, StoryObj } from '@storybook/react-vite';
import { ReviewCard } from './ReviewCard';

const meta = {
  title: 'Organisms/ReviewCard',
  component: ReviewCard,
  args: { author: '밥친구', score: '4.5', date: '2주 전', body: '“틀어놓고 밥 먹기 제일 좋은 텐션. 집중 안 해도 웃겨요.”', likes: 24 },
} satisfies Meta<typeof ReviewCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 456 }}>
        <Story />
      </div>
    ),
  ],
};
export const List: Story = {
  args: { layout: 'list' },
  decorators: [
    (Story) => (
      <div style={{ width: 1128 }}>
        <Story />
      </div>
    ),
  ],
};

/** Figma Layout 2종 */
export const AllLayouts: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ width: 456 }}>
        <ReviewCard {...args} layout="card" />
      </div>
      <div style={{ maxWidth: 1128 }}>
        <ReviewCard {...args} layout="list" />
      </div>
    </div>
  ),
};
