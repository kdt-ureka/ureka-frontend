import type { Meta, StoryObj } from '@storybook/react-vite';
import { SummaryCard } from './SummaryCard';

const meta = {
  title: 'Molecules/SummaryCard',
  component: SummaryCard,
  args: { label: '미확인 알림', value: '0', sub: '보조 설명' },
  decorators: [
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SummaryCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithoutSub: Story = { args: { label: '진행 중 장애', value: '2', sub: undefined } };
