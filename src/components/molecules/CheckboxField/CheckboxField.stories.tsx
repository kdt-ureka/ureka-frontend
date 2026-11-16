import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { CheckboxField } from './CheckboxField';

const meta = {
  title: 'Molecules/CheckboxField',
  component: CheckboxField,
  args: { label: '로그인 상태 유지' },
} satisfies Meta<typeof CheckboxField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma State 전체 (Unchecked / Checked) + 비활성 */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 24 }}>
      <CheckboxField label="로그인 상태 유지" />
      <CheckboxField label="로그인 상태 유지" checked />
      <CheckboxField label="로그인 상태 유지" disabled />
    </div>
  ),
};

export const Default: Story = {};
export const Checked: Story = { args: { checked: true } };

function Stateful() {
  const [checked, setChecked] = useState(false);
  return <CheckboxField label="이미 본 작품 제외" checked={checked} onCheckedChange={setChecked} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
