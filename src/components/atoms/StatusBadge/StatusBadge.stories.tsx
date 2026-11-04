import type { Meta, StoryObj } from '@storybook/react-vite';
import { StatusBadge } from './StatusBadge';

const meta = {
  title: 'Atoms/StatusBadge',
  component: StatusBadge,
  args: { children: '정상', tone: 'success' },
} satisfies Meta<typeof StatusBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Danger: Story = { args: { children: '장애', tone: 'danger' } };
export const Warning: Story = { args: { children: '주의', tone: 'warning' } };
export const Info: Story = { args: { children: '안내', tone: 'info' } };
export const Neutral: Story = { args: { children: '대기', tone: 'neutral' } };
