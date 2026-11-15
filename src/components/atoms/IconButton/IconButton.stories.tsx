import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CSSProperties } from 'react';
import { IconButton, type IconButtonProps } from './IconButton';

const meta = {
  title: 'Atoms/IconButton',
  component: IconButton,
  // TODO(icon): icon/arrow-left — icons.ts에 없어 close로 대신 보여 준다
  args: { icon: 'close', label: '닫기' },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

const VARIANTS: NonNullable<IconButtonProps['variant']>[] = ['primary', 'secondary', 'ghost'];
const SIZES: NonNullable<IconButtonProps['size']>[] = ['l', 'm', 's'];

const grid: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(6, max-content)',
  gap: 24,
  alignItems: 'center',
};

/** Figma Icon Button 세트 전체: 줄 = Type, 열 = Size(L/M/S) × State(Default/Disabled) */
export const AllVariants: Story = {
  render: (args) => (
    <div style={grid}>
      {VARIANTS.flatMap((variant) =>
        [false, true].flatMap((disabled) =>
          SIZES.map((size) => (
            <IconButton key={`${variant}-${String(disabled)}-${size}`} {...args} variant={variant} size={size} disabled={disabled} />
          )),
        ),
      )}
    </div>
  ),
};

export const Ghost: Story = {};
export const Primary: Story = { args: { variant: 'primary', icon: 'plus', label: '추가' } };
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Large: Story = { args: { size: 'l' } };
export const Small: Story = { args: { size: 's' } };
export const Disabled: Story = { args: { disabled: true } };
