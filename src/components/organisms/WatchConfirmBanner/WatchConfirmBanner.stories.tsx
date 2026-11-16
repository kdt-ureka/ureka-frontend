import type { Meta, StoryObj } from '@storybook/react-vite';
import { WatchConfirmBanner } from './WatchConfirmBanner';

const meta = {
  title: 'Organisms/WatchConfirmBanner',
  component: WatchConfirmBanner,
  args: { question: '어제 ‘출근은 내일’ 보셨어요?', caption: '보러 가기를 누른 작품이에요' },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 1080 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof WatchConfirmBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithoutCaption: Story = { args: { caption: undefined } };
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 375 }}>
        <Story />
      </div>
    ),
  ],
};
