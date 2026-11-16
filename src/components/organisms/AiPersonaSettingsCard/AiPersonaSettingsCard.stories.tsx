import type { Meta, StoryObj } from '@storybook/react-vite';
import { AiPersonaSettingsCard } from './AiPersonaSettingsCard';

const meta = {
  title: 'Organisms/AiPersonaSettingsCard',
  component: AiPersonaSettingsCard,
  args: {
    rows: [
      { label: '구독중인 OTT', tags: ['넷플릭스'] },
      { label: '영화· 드라마', tags: ['액션·어드벤처', 'SF·판타지', '범죄·미스터리·스릴러'] },
      { label: '애니메이션', tags: ['액션·어드벤처', '멜로·로맨스', '코미디'] },
      { label: '시기', tags: ['2020년대', '2010년대'] },
    ],
    onReset: () => {},
  },
  decorators: [
    (Story) => (
      <div style={{ width: 621 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AiPersonaSettingsCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** Figma 설명: 뒤 배경은 overlay/dim-strong */
export const OnDimStrong: Story = {
  decorators: [
    (Story) => (
      <div style={{ padding: 64, background: 'var(--color-overlay-dim-strong)' }}>
        <Story />
      </div>
    ),
  ],
};
