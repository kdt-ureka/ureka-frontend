import type { Meta, StoryObj } from '@storybook/react-vite';
import { WatchConfirmBanner } from './WatchConfirmBanner';

const meta = {
  title: 'Organisms/WatchConfirmBanner',
  component: WatchConfirmBanner,
  args: { question: '어제 출근은 내일 보셨어요?', caption: '보러 가기를 누른 작품이에요' },
} satisfies Meta<typeof WatchConfirmBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
