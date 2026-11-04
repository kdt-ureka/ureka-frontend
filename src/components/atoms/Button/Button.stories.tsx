import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, ButtonLink } from './Button';

const meta = {
  title: 'Atoms/Button',
  component: Button,
  args: { children: '시작하기' },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Large: Story = { args: { size: 'l' } };
export const Medium: Story = { args: { size: 'm' } };
export const Small: Story = { args: { size: 's' } };
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Ghost: Story = { args: { variant: 'ghost' } };
export const SmallWithIcon: Story = { args: { size: 's', leadingIcon: 'plus' } };
export const Disabled: Story = { args: { disabled: true } };
export const AsLink: Story = { render: () => <ButtonLink href="https://example.com">보러 가기</ButtonLink> };
