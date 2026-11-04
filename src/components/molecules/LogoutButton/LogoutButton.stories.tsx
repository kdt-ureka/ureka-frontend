import type { Meta, StoryObj } from '@storybook/react-vite';
import { LogoutButton } from './LogoutButton';

const meta = {
  title: 'Molecules/LogoutButton',
  component: LogoutButton,
} satisfies Meta<typeof LogoutButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
