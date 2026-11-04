import type { Meta, StoryObj } from '@storybook/react-vite';
import { RecentItem } from './RecentItem';

const meta = {
  title: 'Molecules/RecentItem',
  component: RecentItem,
  args: { label: '밥 먹으면서 볼 영화' },
} satisfies Meta<typeof RecentItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Active: Story = { args: { active: true } };
export const WithMore: Story = { args: { onMore: () => {} } };
