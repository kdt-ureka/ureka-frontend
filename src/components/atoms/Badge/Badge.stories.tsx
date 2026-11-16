import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';

const meta = {
  title: 'Atoms/Badge',
  component: Badge,
  args: { children: '배지' },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma Tone 전체 */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 24 }}>
      <Badge tone="brand">배지</Badge>
      <Badge tone="neutral">배지</Badge>
      <Badge tone="secondary">배지</Badge>
    </div>
  ),
};

export const Brand: Story = {};
export const Neutral: Story = { args: { tone: 'neutral' } };
export const Secondary: Story = { args: { tone: 'secondary' } };
