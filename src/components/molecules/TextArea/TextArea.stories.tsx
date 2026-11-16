import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { TextArea } from './TextArea';

const VALUE = '예) 퇴근길에 한 화씩 끊어 보기 딱 좋았어요';
const HELPER = '어떤 순간에 보면 좋을지 함께 적어주세요';

const meta = {
  title: 'Molecules/TextArea',
  component: TextArea,
  args: { label: '리뷰', placeholder: VALUE, helper: HELPER, maxLength: 200, showCounter: true },
  decorators: [(Story) => <div style={{ width: 448 }}>{Story()}</div>],
} satisfies Meta<typeof TextArea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Focused: Story = { args: { focused: true, defaultValue: VALUE.slice(3) } };
export const Filled: Story = { args: { defaultValue: VALUE.slice(3) } };
export const Error: Story = { args: { defaultValue: VALUE.slice(3), error: HELPER } };
export const Disabled: Story = { args: { disabled: true } };
export const Required: Story = { args: { required: true } };

/** Figma State 5종 */
export const AllVariants: Story = {
  decorators: [(Story) => <div style={{ width: 'auto' }}>{Story()}</div>],
  render: (args) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 448px)', gap: 24 }}>
      <TextArea {...args} />
      <TextArea {...args} focused defaultValue={VALUE.slice(3)} />
      <TextArea {...args} defaultValue={VALUE.slice(3)} />
      <TextArea {...args} defaultValue={VALUE.slice(3)} error={HELPER} />
      <TextArea {...args} disabled />
    </div>
  ),
};

function Stateful() {
  const [value, setValue] = useState('');
  return (
    <TextArea label="리뷰" helper={HELPER} value={value} maxLength={200} showCounter onChange={(event) => setValue(event.target.value)} />
  );
}
export const Interactive: Story = { render: () => <Stateful /> };
