import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { CheckboxField } from './CheckboxField';

const meta = {
  title: 'Molecules/CheckboxField',
  component: CheckboxField,
  args: { label: '이미 본 작품 제외' },
} satisfies Meta<typeof CheckboxField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Checked: Story = { args: { checked: true } };

function Stateful() {
  const [checked, setChecked] = useState(false);
  return <CheckboxField label="이미 본 작품 제외" checked={checked} onCheckedChange={setChecked} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
