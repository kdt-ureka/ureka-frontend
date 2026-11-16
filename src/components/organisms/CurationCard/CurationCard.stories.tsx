import type { Meta, StoryObj } from '@storybook/react-vite';
import { CurationCard } from './CurationCard';

const meta = {
  title: 'Organisms/CurationCard',
  component: CurationCard,
  args: {
    tags: ['비 오는 날', '영화', '2시간 이내'],
    title: '빗소리가 배경음이 되는 영화들',
    comment: '대사보다 소리와 화면으로 끌고 가는 작품만 골랐어요. 창밖 빗소리와 겹쳐도 몰입이 깨지지 않아요.',
    byline: '유레카 에디터 A · 연출·사운드',
    href: '#',
    linkLabel: '8편 보기',
  },
  decorators: [
    (Story) => (
      <div style={{ width: 488 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CurationCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Hover: Story = { args: { highlighted: true } };
export const WithoutLink: Story = { args: { href: undefined } };

/** Figma State 2종 */
export const AllStates: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <CurationCard {...args} />
      <CurationCard {...args} highlighted />
    </div>
  ),
};
