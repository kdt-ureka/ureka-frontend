import type { Meta, StoryObj } from '@storybook/react-vite';
import { MascotOrb } from './MascotOrb';

const meta = {
  title: 'Atoms/MascotOrb',
  component: MascotOrb,
} satisfies Meta<typeof MascotOrb>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
