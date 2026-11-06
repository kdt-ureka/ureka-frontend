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

function Stateful() {
  const [value, setValue] = useState<RecFeedbackValue>(null);
  return <RecFeedback value={value} onChange={setValue} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
