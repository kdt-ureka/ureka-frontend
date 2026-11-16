import type { Meta, StoryObj } from '@storybook/react-vite';
import { Character } from './Character';

const meta = {
  title: 'Molecules/Character',
  component: Character,
  args: { message: '메시지' },
} satisfies Meta<typeof Character>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const LongMessage: Story = { args: { message: '상황이나 분위기만 말해도 찾아주는 AI 페르소나에게 물어보세요!' } };
