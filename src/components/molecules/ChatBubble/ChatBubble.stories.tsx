import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChatBubble } from './ChatBubble';

const meta = {
  title: 'Molecules/ChatBubble',
  component: ChatBubble,
  args: { text: '밥 먹으면서 이미 본 영화 제외 30분 이내' },
} satisfies Meta<typeof ChatBubble>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
