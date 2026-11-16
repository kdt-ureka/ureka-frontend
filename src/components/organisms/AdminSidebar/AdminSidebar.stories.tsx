import type { Meta, StoryObj } from '@storybook/react-vite';
import { ADMIN_MENU, AdminSidebar } from './AdminSidebar';

const meta = {
  title: 'Organisms/AdminSidebar',
  component: AdminSidebar,
  args: { page: 'alerts', operator: '운영자 A', environment: '테스트 환경' },
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div style={{ display: 'flex', height: 1080 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AdminSidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Incidents: Story = { args: { page: 'incidents' } };
export const UnknownEnvironment: Story = { args: { environment: undefined } };

/** Figma Page 2종 */
export const AllPages: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 24 }}>
      {ADMIN_MENU.map((item) => (
        <AdminSidebar key={item.key} {...args} page={item.key} />
      ))}
    </div>
  ),
};
