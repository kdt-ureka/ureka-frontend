import type { Meta, StoryObj } from '@storybook/react-vite';
import { BottomNavItem } from './BottomNavItem';

const meta = {
  title: 'Molecules/BottomNavItem',
  component: BottomNavItem,
  args: { icon: 'home', label: '홈' },
  decorators: [(Story) => <div style={{ display: 'flex', width: 75 }}>{Story()}</div>],
} satisfies Meta<typeof BottomNavItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Active: Story = { args: { active: true } };

/** Figma State 2종 */
export const AllVariants: Story = {
  decorators: [(Story) => <div style={{ width: 'auto' }}>{Story()}</div>],
  render: (args) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 75px)', gap: 24 }}>
      <BottomNavItem {...args} />
      <BottomNavItem {...args} active />
    </div>
  ),
};
