import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Toggle } from './Toggle';

const meta = {
  title: 'Atoms/Toggle',
  component: Toggle,
  args: { label: '알림 받기' },
} satisfies Meta<typeof Toggle>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma State 전체 (Off / On) */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 24 }}>
      <Toggle label="Off" />
      <Toggle label="On" on />
    </div>
  ),
};

export const Default: Story = {};
export const On: Story = { args: { on: true } };

function Stateful() {
  const [on, setOn] = useState(false);
  return <Toggle label="알림 받기" on={on} onChange={setOn} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
