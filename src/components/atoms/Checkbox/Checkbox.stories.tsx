import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Checkbox } from './Checkbox';

const meta = {
  title: 'Atoms/Checkbox',
  component: Checkbox,
  args: { 'aria-label': '동의' },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Checked: Story = { args: { checked: true } };
export const Disabled: Story = { args: { disabled: true } };

function Stateful() {
  const [checked, setChecked] = useState(false);
  return <Checkbox aria-label="동의" checked={checked} onCheckedChange={setChecked} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
