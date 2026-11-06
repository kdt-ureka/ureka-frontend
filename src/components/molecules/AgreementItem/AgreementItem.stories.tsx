import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { AgreementItem } from './AgreementItem';

const meta = {
  title: 'Molecules/AgreementItem',
  component: AgreementItem,
  args: { label: '[필수] 서비스 이용약관', linkLabel: '보기', linkHref: '#' },
} satisfies Meta<typeof AgreementItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Checked: Story = { args: { checked: true } };
export const NoLink: Story = { args: { linkLabel: undefined } };

function Stateful() {
  const [checked, setChecked] = useState(false);
  return <AgreementItem label="[필수] 서비스 이용약관" linkLabel="보기" linkHref="#" checked={checked} onCheckedChange={setChecked} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
