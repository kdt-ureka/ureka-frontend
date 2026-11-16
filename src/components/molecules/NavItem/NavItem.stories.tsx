import type { Meta, StoryObj } from '@storybook/react-vite';
import { Icon } from '@/components/atoms/Icon';
import { NavItem } from './NavItem';

const meta = {
  title: 'Molecules/NavItem',
  component: NavItem,
  args: { icon: 'home', children: '메뉴' },
  decorators: [(Story) => <div style={{ width: 216 }}>{Story()}</div>],
} satisfies Meta<typeof NavItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Active: Story = { args: { active: true } };
export const ActiveWithRightIcon: Story = { args: { active: true, trailing: <Icon name="more" size="l" /> } };

/** Figma State 2종 (+ Active의 Right Icon) */
export const AllVariants: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 8 }}>
      <NavItem {...args} />
      <NavItem {...args} active />
      <NavItem {...args} active trailing={<Icon name="more" size="l" />} />
    </div>
  ),
};
