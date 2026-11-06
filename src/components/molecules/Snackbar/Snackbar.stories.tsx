import type { Meta, StoryObj } from '@storybook/react-vite';
import { Snackbar } from './Snackbar';

const meta = {
  title: 'Molecules/Snackbar',
  component: Snackbar,
  args: { message: '추천에서 제외했어요' },
} satisfies Meta<typeof Snackbar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithAction: Story = { args: { actionLabel: '되돌리기' } };
