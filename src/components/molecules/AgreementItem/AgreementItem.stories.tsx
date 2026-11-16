import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { AgreementItem } from './AgreementItem';

const meta = {
  title: 'Molecules/AgreementItem',
  component: AgreementItem,
  args: { label: '[필수] 서비스 이용약관 동의', linkLabel: '보기', linkHref: '#' },
} satisfies Meta<typeof AgreementItem>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma State(Unchecked / Checked) × Show Link 전체 */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 8, width: 448 }}>
      <AgreementItem label="[필수] 서비스 이용약관 동의" linkLabel="보기" linkHref="#" />
      <AgreementItem label="[필수] 서비스 이용약관 동의" linkLabel="보기" linkHref="#" checked />
      <AgreementItem label="[선택] 마케팅 정보 수신 동의" />
      <AgreementItem label="[선택] 마케팅 정보 수신 동의" checked />
    </div>
  ),
};

export const Default: Story = {};
export const Checked: Story = { args: { checked: true } };
export const NoLink: Story = { args: { linkLabel: undefined } };

function Stateful() {
  const [checked, setChecked] = useState(false);
  return <AgreementItem label="[필수] 서비스 이용약관 동의" linkLabel="보기" linkHref="#" checked={checked} onCheckedChange={setChecked} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
