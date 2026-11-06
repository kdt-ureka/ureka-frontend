import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Pagination } from './Pagination';

const meta = {
  title: 'Organisms/Pagination',
  component: Pagination,
  args: { page: 3, total: 10 },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const First: Story = { args: { page: 1 } };
export const FewPages: Story = { args: { page: 2, total: 3 } };

function Stateful() {
  const [page, setPage] = useState(3);
  return <Pagination page={page} total={10} onChange={setPage} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
