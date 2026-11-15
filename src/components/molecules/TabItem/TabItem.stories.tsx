import type { Meta, StoryObj } from '@storybook/react-vite';
import { TabItem } from './TabItem';

const meta = {
  title: 'Molecules/TabItem',
  component: TabItem,
  args: { children: '탭' },
  decorators: [(Story) => <div role="tablist">{Story()}</div>],
} satisfies Meta<typeof TabItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = { args: { selected: true } };

/** Figma State 2종 */
export const AllVariants: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 24 }}>
      <TabItem {...args} />
      <TabItem {...args} selected />
    </div>
  ),
};
