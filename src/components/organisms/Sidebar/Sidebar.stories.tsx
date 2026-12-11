import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import type { SidebarPage } from './Sidebar';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { SIDEBAR_MENU, Sidebar } from './Sidebar';

const RECENTS = [
  '밥 먹으면서 볼 가벼운 예능',
  '자기 전에 잔잔한 영화',
  '퇴근하고 머리 안 쓰고 볼 거',
  '주말 정주행할 스릴러 시리즈',
  '같이 볼 로맨틱 코미디',
  '비 오는 날 보기 좋은 영화',
  '혼자 보는 공포 영화 추천',
  '가족이랑 볼 애니메이션',
  '출근길에 볼 짧은 다큐',
  '오랜만에 다시 볼 명작',
].map((title, index) => ({ id: String(index + 1), title }));

const PROFILE = { name: '원재', subtitle: '' };

/** BrandLogo가 react-router Link라서 Router 안에서만 그려진다 */
const meta = {
  title: 'Organisms/Sidebar',
  component: Sidebar,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div style={{ display: 'flex', height: 1080 }}>
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
  parameters: { layout: 'fullscreen' },
  args: {
    page: 'home',
    account: 'member',
    recents: RECENTS,
    profile: PROFILE,
  },
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Collapsed: Story = { args: { collapsed: true } };
export const ActiveRecent: Story = { args: { activeRecentId: '2' } };
export const WithSubtitle: Story = { args: { profile: { name: '규', subtitle: 'gyu@example.com' } } };
export const Guest: Story = { args: { account: 'guest', profile: undefined, recents: [] } };
/** 접힌 상태에서도 로그인 글자가 보인다 */
export const GuestCollapsed: Story = { args: { account: 'guest', profile: undefined, recents: [], collapsed: true } };
export const RecentsFailed: Story = { args: { recentsFailed: true, onRetryRecents: () => {} } };
/** Figma REC-001 · 기본 · Dark(4285:34320): 유레카! Active + 다시 설정, 새로운 대화, 지금 대화의 더보기 (#106) */
export const EurekaConversation: Story = {
  args: {
    page: 'persona',
    activeRecentId: '1',
    onNewChat: () => {},
    onRenameRecent: () => {},
    onDeleteRecent: () => {},
    onResetPersona: () => {},
  },
};

/** Figma 7:3011 Page 6종 */
export const AllPages: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 24 }}>
      {SIDEBAR_MENU.map((item) => (
        <Sidebar key={item.key} {...args} page={item.key} />
      ))}
    </div>
  ),
};

/** Figma 7:3204 Sidebar · Collapsed Page 6종 */
export const AllPagesCollapsed: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 24 }}>
      {SIDEBAR_MENU.map((item) => (
        <Sidebar key={item.key} {...args} page={item.key} collapsed />
      ))}
    </div>
  ),
};

function Stateful() {
  const [page, setPage] = useState<SidebarPage>('home');
  const [collapsed, setCollapsed] = useState(false);
  return (
    <Sidebar
      page={page}
      collapsed={collapsed}
      account="member"
      recents={RECENTS}
      profile={PROFILE}
      onNavigate={setPage}
      onToggle={() => setCollapsed(!collapsed)}
    />
  );
}
export const Interactive: Story = { render: () => <Stateful /> };
