import type { Meta, StoryObj } from '@storybook/react-vite';
import { ShortsPlayer } from './ShortsPlayer';

const INFO = {
  reason: '재밌게 본 ‘오늘도 한끼’와 비슷해요',
  title: '출근은 내일',
  tags: ['심리 묘사가 정교한', '로맨스', '드라마'],
  description:
    '첫 출근 날 벌어진 예상치 못한 대참사. 우연히 한집에 살게 된 세 남녀의 아슬아슬한 동거가 시작된다.\n서로 다른 상처와 비밀을 가진 세 사람은 점차 얽혀가는 감정 속에서 사랑과 성장의 의미를 찾아간다.',
};

/** Figma 샘플처럼 영상 자리에 그라데이션을 깐다 */
const SAMPLE_VIDEO = (
  <div style={{ width: '100%', height: '100%', background: 'linear-gradient(148.58deg, rgb(30 110 120) 0%, rgb(11 37 48) 71.43%)' }} />
);

const meta = {
  title: 'Organisms/ShortsPlayer',
  component: ShortsPlayer,
  parameters: { layout: 'fullscreen' },
  args: { video: SAMPLE_VIDEO, info: INFO, progress: 0.33 },
  decorators: [
    (Story) => (
      <div style={{ padding: 24 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ShortsPlayer>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma 436:29 (Shorts Info Expanded) */
export const Default: Story = { args: { info: { ...INFO, defaultExpanded: true } } };
export const Collapsed: Story = {};
export const Saved: Story = { args: { saved: true } };
export const NoVideo: Story = { args: { video: undefined, progress: 0 } };
