import type { Meta, StoryObj } from '@storybook/react-vite';
import { DropdownChip } from './DropdownChip';

const meta = {
  title: 'Atoms/DropdownChip',
  component: DropdownChip,
  args: { children: '장르' },
} satisfies Meta<typeof DropdownChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Open: Story = { args: { open: true } };
export const Selected: Story = { args: { selected: true } };
