import type { Meta, StoryObj } from '@storybook/react-vite';
import { StatusBadge } from './StatusBadge';

const meta = {
  title: 'Atoms/StatusBadge',
  component: StatusBadge,
  args: { children: '정상', tone: 'success' },
} satisfies Meta<typeof StatusBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma Tone 전체 (Danger / Warning / Success / Info / Neutral) */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16 }}>
      <StatusBadge tone="danger">상태</StatusBadge>
      <StatusBadge tone="warning">상태</StatusBadge>
      <StatusBadge tone="success">상태</StatusBadge>
      <StatusBadge tone="info">상태</StatusBadge>
      <StatusBadge tone="neutral">상태</StatusBadge>
    </div>
  ),
};

export const Default: Story = {};
export const Danger: Story = { args: { children: '장애', tone: 'danger' } };
export const Warning: Story = { args: { children: '주의', tone: 'warning' } };
export const Info: Story = { args: { children: '안내', tone: 'info' } };
export const Neutral: Story = { args: { children: '대기', tone: 'neutral' } };
