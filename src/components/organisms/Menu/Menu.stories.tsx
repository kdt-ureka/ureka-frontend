import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Menu } from './Menu';

const items = [
  { key: 'written', label: '작성순' },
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
/** 이름 변경·삭제 같은 동작 메뉴 (선택 표시 없음) */
export const Actions: Story = {
  args: {
    label: '대화 메뉴',
    value: undefined,
    items: [
      { key: 'rename', label: '이름 변경' },
      { key: 'delete', label: '삭제' },
    ],
  },
};

function Stateful() {
  const [value, setValue] = useState('latest');
  return <Menu label="정렬" items={items} value={value} onSelect={setValue} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
