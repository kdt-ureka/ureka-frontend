import type { Meta, StoryObj } from '@storybook/react-vite';
import { ShortsInfo } from './ShortsInfo';

const meta = {
  title: 'Molecules/ShortsInfo',
  component: ShortsInfo,
  args: {
    reason: '재밌게 본 ‘오늘도 한끼’와 비슷해요',
    title: '출근은 내일',
    tags: ['심리 묘사가 정교한', '로맨스', '드라마'],
    description:
      '첫 출근 날 벌어진 예상치 못한 대참사. 우연히 한집에 살게 된 세 남녀의 아슬아슬한 동거가 시작된다.\n서로 다른 상처와 비밀을 가진 세 사람은 점차 얽혀가는 감정 속에서 사랑과 성장의 의미를 찾아간다.',
  },
  /** 영상 위에 얹히는 부품이라 어두운 배경에서 본다 */
  decorators: [
    (Story) => (
      <div style={{ padding: 24, background: '#000' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ShortsInfo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Collapsed: Story = {};
export const Expanded: Story = { args: { defaultExpanded: true } };
export const WithoutReason: Story = { args: { reason: undefined } };

/** Figma State 2종 */
export const AllStates: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 40 }}>
      <ShortsInfo {...args} expanded={false} />
      <ShortsInfo {...args} expanded />
    </div>
  ),
};
