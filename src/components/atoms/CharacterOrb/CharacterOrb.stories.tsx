import type { Meta, StoryObj } from '@storybook/react-vite';
import { CharacterOrb } from './CharacterOrb';

const meta = {
  title: 'Atoms/CharacterOrb',
  component: CharacterOrb,
} satisfies Meta<typeof CharacterOrb>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** Figma Images 페이지의 Character Orb (64×64) */
export const Orb: Story = { args: { image: 'orb' } };
