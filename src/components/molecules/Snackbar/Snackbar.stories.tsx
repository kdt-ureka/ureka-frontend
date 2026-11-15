import type { Meta, StoryObj } from '@storybook/react-vite';
import { Snackbar } from './Snackbar';

const meta = {
  title: 'Molecules/Snackbar',
  component: Snackbar,
  args: { message: '메시지를 입력하세요', actionLabel: 'Button' },
} satisfies Meta<typeof Snackbar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma Snackbar: 문구 + CTA */
export const Default: Story = {};
export const WithAction: Story = { args: { message: '추천에서 제외했어요', actionLabel: '되돌리기' } };
export const MessageOnly: Story = { args: { message: '추천에서 제외했어요', actionLabel: undefined } };
