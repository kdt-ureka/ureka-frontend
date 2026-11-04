import type { Meta, StoryObj } from '@storybook/react-vite';
import { AiPersonaSettingsCard } from './AiPersonaSettingsCard';

const meta = {
  title: 'Organisms/AiPersonaSettingsCard',
  component: AiPersonaSettingsCard,
  args: {
    rows: [
      { label: '구독중인 OTT', tags: ['넷플릭스'] },
      { label: '영화·드라마', tags: ['액션·어드벤처', 'SF·판타지'] },
      { label: '시기', tags: ['2020년대', '2010년대'] },
    ],
  },
} satisfies Meta<typeof AiPersonaSettingsCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
