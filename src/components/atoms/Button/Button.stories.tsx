import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CSSProperties } from 'react';
import { Button, ButtonLink, type ButtonSize, type ButtonVariant } from './Button';

const meta = {
  title: 'Atoms/Button',
  component: Button,
  args: { children: '버튼' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'tertiary', 'ghost'] },
    size: { control: 'inline-radio', options: ['l', 'm', 's'] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

const VARIANTS: ButtonVariant[] = ['primary', 'secondary', 'tertiary', 'ghost'];
const SIZES: ButtonSize[] = ['l', 'm', 's'];
const STATES = ['Default', 'Hover', 'Pressed', 'Disabled', 'Loading'] as const;

function stateProps(state: (typeof STATES)[number]) {
  if (state === 'Hover') return { 'data-state': 'hover' };
  if (state === 'Pressed') return { 'data-state': 'pressed' };
  if (state === 'Disabled') return { disabled: true };
  if (state === 'Loading') return { loading: true };
  return {};
}

const grid: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: `120px repeat(${STATES.length}, max-content) 200px`,
  gap: 16,
  alignItems: 'center',
  color: 'var(--color-text-secondary)',
  font: 'var(--font-label-small)',
};

/** Figma Button 세트 전체: Type × Size × State, 마지막 열은 Width=Fill */
export const AllVariants: Story = {
  render: () => (
    <div style={grid}>
      <span />
      {STATES.map((state) => (
        <span key={state}>{state}</span>
      ))}
      <span>Fill</span>
      {VARIANTS.flatMap((variant) =>
        SIZES.map((size) => (
          <div key={`${variant}-${size}`} style={{ display: 'contents' }}>
            <span>
              {variant} / {size.toUpperCase()}
            </span>
            {STATES.map((state) => (
              <Button key={state} variant={variant} size={size} {...stateProps(state)}>
                버튼
              </Button>
            ))}
            <Button variant={variant} size={size} fullWidth>
              버튼
            </Button>
          </div>
        )),
      )}
    </div>
  ),
};

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Tertiary: Story = { args: { variant: 'tertiary' } };
export const Ghost: Story = { args: { variant: 'ghost' } };
export const Large: Story = { args: { size: 'l' } };
export const Small: Story = { args: { size: 's' } };
export const Disabled: Story = { args: { disabled: true } };
export const Loading: Story = { args: { loading: true } };
export const FullWidth: Story = { args: { fullWidth: true, size: 'l' } };
export const WithIcons: Story = { args: { leadingIcon: 'plus', trailingIcon: 'share' } };
export const AsLink: Story = {
  render: () => (
    <ButtonLink href="https://example.com" variant="secondary">
      보러 가기
    </ButtonLink>
  ),
};
