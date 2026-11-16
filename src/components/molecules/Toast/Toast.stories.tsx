import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@/components/atoms/Button';
import { Toast } from './Toast';

const meta = {
  title: 'Molecules/Toast',
  component: Toast,
  args: { message: '메시지를 입력하세요', duration: 0 },
} satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {};
export const Error: Story = { args: { type: 'error' } };
export const Info: Story = { args: { type: 'info' } };

/** Figma Type 3종 */
export const AllVariants: Story = {
  render: (args) => (
    <div style={{ display: 'grid', justifyItems: 'start', gap: 16 }}>
      <Toast {...args} type="success" />
      <Toast {...args} type="error" />
      <Toast {...args} type="info" />
    </div>
  ),
};

function AutoDismiss() {
  const [shown, setShown] = useState(0);
  return (
    <div style={{ display: 'grid', justifyItems: 'start', gap: 16 }}>
      <Button size="s" onClick={() => setShown((count) => count + 1)}>
        토스트 띄우기
      </Button>
      {shown > 0 && <Toast key={shown} message="저장했어요" onClose={() => setShown(0)} />}
    </div>
  );
}
/** 4초 뒤 저절로 사라진다 */
export const AutoDismissAfter4s: Story = { render: () => <AutoDismiss /> };
