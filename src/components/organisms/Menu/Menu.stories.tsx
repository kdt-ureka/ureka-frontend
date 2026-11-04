import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Menu } from './Menu';

const items = [
  { key: 'latest', label: '최신순' },
  { key: 'rating', label: '평점순' },
];

const meta = {
  title: 'Organisms/Menu',
  component: Menu,
  args: { label: '정렬', items, value: 'latest' },
} satisfies Meta<typeof Menu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

function Stateful() {
  const [value, setValue] = useState('latest');
  return <Menu label="정렬" items={items} value={value} onSelect={setValue} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
