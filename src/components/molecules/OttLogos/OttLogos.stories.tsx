import type { Meta, StoryObj } from '@storybook/react-vite';
import { OttLogos } from './OttLogos';

const meta = {
  title: 'Molecules/OttLogos',
  component: OttLogos,
  args: { services: ['netflix', 'tving', 'watcha'] },
} satisfies Meta<typeof OttLogos>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const All: Story = { args: { services: ['netflix', 'tving', 'coupangplay', 'disneyplus', 'wavve', 'watcha', 'laftel'] } };
