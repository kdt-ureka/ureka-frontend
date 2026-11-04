import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { RatingInput } from './RatingInput';

const meta = {
  title: 'Molecules/RatingInput',
  component: RatingInput,
} satisfies Meta<typeof RatingInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Three: Story = { args: { value: 3 } };
export const Five: Story = { args: { value: 5 } };

function Stateful() {
  const [value, setValue] = useState(0);
  return <RatingInput value={value} onChange={setValue} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
