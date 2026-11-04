import type { Meta, StoryObj } from '@storybook/react-vite';
import { SidebarToggle } from './SidebarToggle';

const meta = {
  title: 'Molecules/SidebarToggle',
  component: SidebarToggle,
} satisfies Meta<typeof SidebarToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
