import type { Meta, StoryObj } from '@storybook/react-vite';
import { RecentItem } from './RecentItem';

const meta = {
  title: 'Molecules/RecentItem',
  component: RecentItem,
  args: { label: '최근 대화 제목' },
  decorators: [(Story) => <div style={{ width: 216 }}>{Story()}</div>],
} satisfies Meta<typeof RecentItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Active: Story = { args: { active: true, onMore: () => {} } };
export const WithMore: Story = { args: { onMore: () => {} } };
export const LongLabel: Story = { args: { label: '밥 먹으면서 볼 수 있는 30분 이내 가벼운 영화 추천' } };

/** Figma State 2종 */
export const AllVariants: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 8 }}>
      <RecentItem {...args} />
      <RecentItem {...args} active onMore={() => {}} />
    </div>
  ),
};
