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

/** Figma State 전체 (Unchecked / Checked / Disabled) + 체크된 채 비활성 */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 24 }}>
      <Checkbox aria-label="Unchecked" />
      <Checkbox aria-label="Checked" checked />
      <Checkbox aria-label="Disabled" disabled />
      <Checkbox aria-label="Checked Disabled" checked disabled />
    </div>
  ),
};

export const Default: Story = {};
export const Checked: Story = { args: { checked: true } };
export const Disabled: Story = { args: { disabled: true } };

function Stateful() {
  const [checked, setChecked] = useState(false);
  return <Checkbox aria-label="동의" checked={checked} onCheckedChange={setChecked} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
