import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChatComposer } from './ChatComposer';

const meta = {
  title: 'Organisms/ChatComposer',
  component: ChatComposer,
  args: { value: '' },
} satisfies Meta<typeof ChatComposer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Filled: Story = { args: { value: '30분 이내로 볼 영화' } };
export const Disabled: Story = { args: { value: '답변 생성 중', disabled: true } };

export const Sending: Story = { args: { value: '30분 이내로 볼 영화', sending: true } };

function Stateful() {
  const [value, setValue] = useState('');
  return <ChatComposer value={value} onChange={setValue} onSubmit={() => setValue('')} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
