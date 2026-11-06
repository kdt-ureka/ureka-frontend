import type { Meta, StoryObj } from '@storybook/react-vite';
import { Character } from './Character';

const meta = {
  title: 'Molecules/Character',
  component: Character,
  args: { message: '오늘은 어떤 작품이 끌려요?' },
} satisfies Meta<typeof Character>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
