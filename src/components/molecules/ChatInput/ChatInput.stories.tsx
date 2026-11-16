import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChatInput } from './ChatInput';

const meta = {
  title: 'Molecules/ChatInput',
  component: ChatInput,
  args: { value: '', onVoice: () => undefined, onSubmit: () => undefined },
  decorators: [(Story) => <div style={{ width: 1048, maxWidth: '100%' }}>{Story()}</div>],
} satisfies Meta<typeof ChatInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Filled: Story = { args: { value: '퇴근하고 머리 안 쓰고 볼 거' } };
export const WithoutVoice: Story = { args: { onVoice: undefined } };
export const Disabled: Story = { args: { disabled: true } };

function Stateful() {
  const [value, setValue] = useState('');
  return <ChatInput value={value} onChange={setValue} onSubmit={() => setValue('')} onVoice={() => undefined} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
