import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { AgreementAll } from './AgreementAll';

const meta = {
  title: 'Organisms/AgreementAll',
  component: AgreementAll,
} satisfies Meta<typeof AgreementAll>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Checked: Story = { args: { checked: true } };

function Stateful() {
  const [checked, setChecked] = useState(false);
  return <AgreementAll checked={checked} onCheckedChange={setChecked} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
