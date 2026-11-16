import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Pagination } from './Pagination';

const meta = {
  title: 'Organisms/Pagination',
  component: Pagination,
  args: { page: 1, total: 10 },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma Pagination은 변형이 하나다(1페이지 선택). 위치별 모양을 함께 보여 준다 */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      <Pagination page={1} total={10} />
      <Pagination page={5} total={10} />
      <Pagination page={10} total={10} />
      <Pagination page={2} total={3} />
    </div>
  ),
};

export const Default: Story = {};
export const Middle: Story = { args: { page: 5 } };
export const FewPages: Story = { args: { page: 2, total: 3 } };

function Stateful() {
  const [page, setPage] = useState(3);
  return <Pagination page={page} total={10} onChange={setPage} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
