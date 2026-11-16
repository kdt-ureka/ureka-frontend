import type { Meta, StoryObj } from '@storybook/react-vite';
import { DropdownChip } from './DropdownChip';

const meta = {
  title: 'Atoms/DropdownChip',
  component: DropdownChip,
  args: { children: '지역' },
} satisfies Meta<typeof DropdownChip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma State 전체 (Default / Open / Selected) */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16 }}>
      <DropdownChip>지역</DropdownChip>
      <DropdownChip open>지역</DropdownChip>
      <DropdownChip selected>지역</DropdownChip>
    </div>
  ),
};

export const Default: Story = {};
export const Open: Story = { args: { open: true } };
export const Selected: Story = { args: { selected: true } };
