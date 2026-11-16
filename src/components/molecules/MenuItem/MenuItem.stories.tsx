import type { Meta, StoryObj } from '@storybook/react-vite';
import { MenuItem } from './MenuItem';

const meta = {
  title: 'Molecules/MenuItem',
  component: MenuItem,
  args: { children: '작성순' },
  decorators: [(Story) => <div style={{ width: 220 }}>{Story()}</div>],
} satisfies Meta<typeof MenuItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = { args: { selected: true } };
export const Action: Story = { args: { children: '이름 변경' } };

/** Figma State 3종. Hover는 :hover와 키보드 포커스로 같은 모양이 된다 */
export const AllVariants: Story = {
  render: (args) => (
    <div role="menu" style={{ display: 'grid', gap: 8 }}>
      <MenuItem {...args} selected={false} />
      <MenuItem {...args} selected={false} style={{ background: 'var(--color-surface-raised)' }} />
      <MenuItem {...args} selected />
    </div>
  ),
};
