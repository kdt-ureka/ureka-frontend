import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { TextField } from './TextField';

const meta = {
  title: 'Molecules/TextField',
  component: TextField,
  args: { label: '이메일', placeholder: 'name@example.com' },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Required: Story = { args: { required: true } };
export const Helper: Story = { args: { helper: '인증 메일을 보내드려요' } };
export const Error: Story = { args: { error: '이메일 형식이 아니에요' } };
export const Disabled: Story = { args: { disabled: true } };
export const Focused: Story = { args: { autoFocus: true } };
export const Filled: Story = { args: { defaultValue: 'name@example.com' } };
export const NoLabel: Story = { args: { label: undefined, 'aria-label': '이메일' } };

function Stateful() {
  const [value, setValue] = useState('');
  return (
    <TextField
      label="이메일"
      value={value}
      error={value.includes('@') || !value ? undefined : '이메일 형식이 아니에요'}
      onChange={(event) => setValue(event.target.value)}
    />
  );
}
export const Interactive: Story = { render: () => <Stateful /> };
