import type { Meta, StoryObj } from '@storybook/react-vite';
import { SummaryCard } from './SummaryCard';

const meta = {
  title: 'Molecules/SummaryCard',
  component: SummaryCard,
  args: { label: '미확인 알림', value: '0', sub: '보조 설명' },
} satisfies Meta<typeof SummaryCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
