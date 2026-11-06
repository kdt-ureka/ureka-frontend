import { useState } from 'react';
import type { SidebarPage } from './Sidebar';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Sidebar } from './Sidebar';

const meta = {
  title: 'Organisms/Sidebar',
  component: Sidebar,
  args: {
    page: 'home',
    recents: [
      { id: '1', title: '밥 먹으면서 볼 영화' },
      { id: '2', title: '주말에 정주행할 드라마' },
    ],
    activeRecentId: '1',
    profile: { name: '규', subtitle: '페르소나 · 일반' },
  },
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Guest: Story = { args: { profile: undefined, recents: [] } };
export const Collapsed: Story = { args: { collapsed: true } };

function Stateful() {
  const [page, setPage] = useState<SidebarPage>('home');
  const [collapsed, setCollapsed] = useState(false);
  return (
    <Sidebar
      page={page}
      collapsed={collapsed}
      profile={{ name: '규', subtitle: '페르소나 · 일반' }}
      onNavigate={setPage}
      onToggle={() => setCollapsed(!collapsed)}
    />
  );
}
export const Interactive: Story = { render: () => <Stateful /> };
