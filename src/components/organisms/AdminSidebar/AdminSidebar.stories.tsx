import type { Meta, StoryObj } from '@storybook/react-vite';
import { AdminSidebar } from './AdminSidebar';

const meta = {
  title: 'Organisms/AdminSidebar',
  component: AdminSidebar,
  args: { page: 'alerts', operator: '운영자 A' },
} satisfies Meta<typeof AdminSidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Incidents: Story = { args: { page: 'incidents' } };
