import type { Meta, StoryObj } from '@storybook/react-vite';
import { SidebarToggle } from './SidebarToggle';

const meta = {
  title: 'Molecules/SidebarToggle',
  component: SidebarToggle,
} satisfies Meta<typeof SidebarToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma Sidebar Toggle은 변형이 하나다 */
export const Default: Story = {};
export const Expand: Story = { args: { label: '사이드바 펼치기' } };
