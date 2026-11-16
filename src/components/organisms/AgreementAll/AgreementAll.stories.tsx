import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { AgreementAll } from './AgreementAll';

const meta = {
  title: 'Organisms/AgreementAll',
  component: AgreementAll,
  decorators: [(Story) => <div style={{ width: 448 }}>{Story()}</div>],
} satisfies Meta<typeof AgreementAll>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma State 전체 (Unchecked / Checked) */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      <AgreementAll />
      <AgreementAll checked />
    </div>
  ),
};

export const Default: Story = {};
export const Checked: Story = { args: { checked: true } };

function Stateful() {
  const [checked, setChecked] = useState(false);
  return <AgreementAll checked={checked} onCheckedChange={setChecked} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
