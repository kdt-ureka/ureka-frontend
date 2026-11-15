import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CSSProperties } from 'react';
import { SocialButton, type SocialProvider } from './SocialButton';

const meta = {
  title: 'Atoms/SocialButton',
  component: SocialButton,
  args: { provider: 'kakao' },
  render: (args) => (
    <div style={{ width: 335 }}>
      <SocialButton {...args} />
    </div>
  ),
} satisfies Meta<typeof SocialButton>;

export default meta;
type Story = StoryObj<typeof meta>;

const PROVIDERS: SocialProvider[] = ['kakao', 'naver', 'apple', 'google'];
const STATES = ['Default', 'Hover', 'Pressed', 'Disabled'] as const;

const grid: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(4, 335px)',
  gap: 24,
  color: 'var(--color-text-secondary)',
  font: 'var(--font-label-small)',
};

/** Figma Social Login Button 세트 전체: 줄 = Type, 열 = State */
export const AllVariants: Story = {
  render: () => (
    <div style={grid}>
      {STATES.map((state) => (
        <span key={state}>{state}</span>
      ))}
      {PROVIDERS.flatMap((provider) =>
        STATES.map((state) => (
          <SocialButton
            key={`${provider}-${state}`}
            provider={provider}
            disabled={state === 'Disabled'}
            data-state={state === 'Hover' ? 'hover' : state === 'Pressed' ? 'pressed' : undefined}
          />
        )),
      )}
    </div>
  ),
};

export const Kakao: Story = {};
export const Naver: Story = { args: { provider: 'naver' } };
export const Apple: Story = { args: { provider: 'apple' } };
export const Google: Story = { args: { provider: 'google' } };
export const Disabled: Story = { args: { disabled: true } };
