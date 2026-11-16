import type { Meta, StoryObj } from '@storybook/react-vite';
import { NavIcon } from './NavIcon';

const meta = {
  title: 'Molecules/NavIcon',
  component: NavIcon,
  args: { icon: 'home', label: '홈' },
} satisfies Meta<typeof NavIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Active: Story = { args: { active: true } };

/** Figma State 2종 */
export const AllVariants: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 8 }}>
      <NavIcon {...args} />
      <NavIcon {...args} active />
    </div>
  ),
};
