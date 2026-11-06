import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { TextArea } from './TextArea';

const meta = {
  title: 'Molecules/TextArea',
  component: TextArea,
  args: { label: '리뷰', value: '좋았어요', maxLength: 300, showCounter: true, readOnly: true },
} satisfies Meta<typeof TextArea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Focused: Story = { args: { autoFocus: true } };
export const Error: Story = { args: { error: '내용을 입력해 주세요' } };

function Stateful() {
  const [value, setValue] = useState('');
  return <TextArea label="리뷰" value={value} maxLength={300} showCounter onChange={(event) => setValue(event.target.value)} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
