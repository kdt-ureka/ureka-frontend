import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { TabList } from './TabList';

const tabs = [
  { key: 'review', label: '리뷰' },
  { key: 'info', label: '정보' },
  { key: 'cast', label: '출연진' },
];

const meta = {
  title: 'Organisms/TabList',
  component: TabList,
  args: { label: '작품 정보', tabs, value: 'review' },
} satisfies Meta<typeof TabList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

function Stateful() {
  const [value, setValue] = useState('review');
  return <TabList label="작품 정보" tabs={tabs} value={value} onChange={setValue} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
