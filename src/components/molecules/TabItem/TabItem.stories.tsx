import type { Meta, StoryObj } from '@storybook/react-vite';
import { TabItem } from './TabItem';

const meta = {
  title: 'Molecules/TabItem',
  component: TabItem,
  args: { children: '리뷰' },
} satisfies Meta<typeof TabItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = { args: { selected: true } };
