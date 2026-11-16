import type { Meta, StoryObj } from '@storybook/react-vite';
import { QuotaBanner } from './QuotaBanner';

const meta = {
  title: 'Organisms/QuotaBanner',
  component: QuotaBanner,
  args: { onAction: () => {}, onClose: () => {} },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 1048, padding: '24px 24px 0' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof QuotaBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma 7:3406 */
export const Default: Story = {};
export const WithoutClose: Story = { args: { onClose: undefined } };
export const Member: Story = {
  args: { description: '오늘 질문 횟수를 모두 사용했어요. 내일 다시 이용할 수 있어요.', actionLabel: '', onClose: undefined },
};
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 375 }}>
        <Story />
      </div>
    ),
  ],
};
