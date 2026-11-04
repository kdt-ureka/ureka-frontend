import type { Meta, StoryObj } from '@storybook/react-vite';
import { CharacterOrb } from './CharacterOrb';

const meta = {
  title: 'Atoms/CharacterOrb',
  component: CharacterOrb,
} satisfies Meta<typeof CharacterOrb>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
