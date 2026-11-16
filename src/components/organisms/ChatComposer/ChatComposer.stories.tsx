import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChatComposer } from './ChatComposer';

const meta = {
  title: 'Organisms/ChatComposer',
  component: ChatComposer,
  args: { value: '', onVoice: () => undefined },
  decorators: [(Story) => <div style={{ width: 1256, maxWidth: '100%' }}>{Story()}</div>],
} satisfies Meta<typeof ChatComposer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Filled: Story = { args: { value: '밥 먹으면서  이미 본 영화 제외  30분 이내' } };
export const WithoutDisclaimer: Story = { args: { value: '30분 이내로 볼 영화', showDisclaimer: false } };
export const WithoutVoice: Story = { args: { onVoice: undefined } };
export const Disabled: Story = { args: { value: '답변 생성 중', disabled: true } };
export const Sending: Story = { args: { value: '30분 이내로 볼 영화', sending: true } };
export const Error: Story = { args: { value: ' ', error: '메시지를 입력해 주세요.' } };

function Stateful() {
  const [value, setValue] = useState('');
  return <ChatComposer value={value} onChange={setValue} onSubmit={() => setValue('')} onVoice={() => undefined} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
