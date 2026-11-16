import type { Meta, StoryObj } from '@storybook/react-vite';
import { SpeechBubble } from './SpeechBubble';

const meta = {
  title: 'Atoms/SpeechBubble',
  component: SpeechBubble,
  args: { text: '제목이 기억나지\n않나요?' },
} satisfies Meta<typeof SpeechBubble>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
