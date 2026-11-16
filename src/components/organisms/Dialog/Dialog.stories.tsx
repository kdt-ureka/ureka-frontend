import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@/components/atoms/Button';
import { Dialog } from './Dialog';

const meta = {
  title: 'Organisms/Dialog',
  component: Dialog,
  args: {
    open: true,
    title: '페르소나를 삭제할까요?',
    onClose: () => {},
    children: <Button>삭제</Button>,
  },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const LongContent: Story = {
  args: {
    title: '약관',
    children: <p style={{ margin: 0 }}>{'서비스 이용약관 본문입니다. '.repeat(80)}</p>,
  },
};
