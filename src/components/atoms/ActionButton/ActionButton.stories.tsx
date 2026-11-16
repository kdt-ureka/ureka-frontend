import type { Meta, StoryObj } from '@storybook/react-vite';
import { ActionButton } from './ActionButton';

const meta = {
  title: 'Atoms/ActionButton',
  component: ActionButton,
  args: { icon: 'save', label: '보관' },
  // 영상 위에서 쓰는 부품이라 어두운 바탕 위에 보여 준다 (Figma 미리보기 배경 surface/raised)
  decorators: [
    (Story) => (
      <div data-theme="dark" style={{ display: 'inline-flex', padding: 12, borderRadius: 12, background: 'var(--color-surface-raised)' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ActionButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma Action Button 세트 전체: Type=Default / Outline */
export const AllVariants: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 16 }}>
      <ActionButton {...args} variant="default" />
      <ActionButton {...args} variant="outline" />
    </div>
  ),
};
export const Default: Story = {};
export const Outline: Story = { args: { variant: 'outline' } };
export const Share: Story = { args: { icon: 'share', label: '공유' } };
