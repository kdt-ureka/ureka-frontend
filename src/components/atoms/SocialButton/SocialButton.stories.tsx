import type { Meta, StoryObj } from '@storybook/react-vite';
import { SocialButton } from './SocialButton';

const meta = {
  title: 'Atoms/SocialButton',
  component: SocialButton,
  args: { provider: 'kakao' },
} satisfies Meta<typeof SocialButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Google: Story = { args: { provider: 'google' } };
export const Naver: Story = { args: { provider: 'naver' } };
export const Apple: Story = { args: { provider: 'apple' } };
