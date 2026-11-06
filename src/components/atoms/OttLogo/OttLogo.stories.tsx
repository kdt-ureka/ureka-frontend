import type { Meta, StoryObj } from '@storybook/react-vite';
import { OttLogo } from './OttLogo';

const meta = {
  title: 'Atoms/OttLogo',
  component: OttLogo,
  args: { service: 'netflix' },
} satisfies Meta<typeof OttLogo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Small: Story = { args: { size: 's' } };
export const Medium: Story = { args: { size: 'm', service: 'tving' } };
export const Large: Story = { args: { size: 'l', service: 'tving' } };
