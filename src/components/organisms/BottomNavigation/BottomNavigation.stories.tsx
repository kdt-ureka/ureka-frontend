import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { BOTTOM_NAV_ITEMS, BottomNavigation } from './BottomNavigation';

const meta = {
  title: 'Organisms/BottomNavigation',
  component: BottomNavigation,
  args: { active: 'home' },
  decorators: [(Story) => <div style={{ width: 375 }}>{Story()}</div>],
} satisfies Meta<typeof BottomNavigation>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Home: Story = {};

/** Figma Active 5종 (홈 · AI 추천 · 숏츠 · 검색 · 마이) */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 24 }}>
      {BOTTOM_NAV_ITEMS.map((item) => (
        <BottomNavigation key={item.key} active={item.key} />
      ))}
    </div>
  ),
};

function Stateful() {
  const [active, setActive] = useState('home');
  return <BottomNavigation active={active} onNavigate={setActive} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
