import type { Meta, StoryObj } from '@storybook/react-vite';
import { Divider } from './Divider';

const meta = {
  title: 'Atoms/Divider',
  component: Divider,
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Subtle: Story = { args: { tone: 'subtle' } };
export const Strong: Story = { args: { tone: 'strong' } };
export const Vertical: Story = { args: { orientation: 'vertical' } };
export const VerticalStrong: Story = { args: { orientation: 'vertical', tone: 'strong' } };
