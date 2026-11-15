import { useState } from 'react';
import type { RecFeedbackValue } from './RecFeedback';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { RecFeedback } from './RecFeedback';

const meta = {
  title: 'Organisms/RecFeedback',
  component: RecFeedback,
} satisfies Meta<typeof RecFeedback>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Liked: Story = { args: { value: 'liked' } };
export const Disliked: Story = { args: { value: 'disliked' } };
export const DislikedWithReason: Story = { args: { value: 'disliked', reason: '취향이 아니에요' } };

/** Figma State 3종 */
export const AllStates: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <RecFeedback />
      <RecFeedback value="liked" />
      <RecFeedback value="disliked" />
    </div>
  ),
};

function Stateful() {
  const [value, setValue] = useState<RecFeedbackValue>(null);
  const [reason, setReason] = useState<string | null>(null);
  return <RecFeedback value={value} onChange={setValue} reason={reason} onReason={setReason} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
