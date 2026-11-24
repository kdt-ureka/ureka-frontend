import type { Meta, StoryObj } from '@storybook/react-vite';
import { BotCheckDialog } from './BotCheckDialog';

const meta = {
  title: 'Organisms/BotCheckDialog',
  component: BotCheckDialog,
  args: {
    open: true,
    onClose: () => {},
  },
} satisfies Meta<typeof BotCheckDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 위젯이 뜨기 전 빈 자리 */
export const Default: Story = {};

/** 체크박스가 그려지기 전 몇 초. 멈춘 것으로 오해하지 않게 '불러오는 중'을 보여 준다 */
export const Loading: Story = {
  args: { loading: true },
};

/** 위젯 자리에 Turnstile(300×65)이 그려진 모양. 스토리에서는 실제 위젯을 부르지 않는다 */
export const WithWidgetPlaceholder: Story = {
  args: {
    widgetRef: (node) => {
      if (!node || node.childElementCount) return;
      const box = document.createElement('div');
      box.style.cssText = 'width:300px;height:65px;border:1px dashed var(--color-border-default);border-radius:4px';
      node.appendChild(box);
    },
  },
};
