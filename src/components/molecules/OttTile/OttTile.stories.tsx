import type { Meta, StoryObj } from '@storybook/react-vite';
import { OttTile } from './OttTile';

const meta = {
  title: 'Molecules/OttTile',
  component: OttTile,
  args: { service: 'netflix' },
} satisfies Meta<typeof OttTile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = { args: { selected: true } };
export const Horizontal: Story = { args: { layout: 'horizontal' } };
