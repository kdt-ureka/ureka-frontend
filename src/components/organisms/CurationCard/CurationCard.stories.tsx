import type { Meta, StoryObj } from '@storybook/react-vite';
import { CurationCard } from './CurationCard';

const meta = {
  title: 'Organisms/CurationCard',
  component: CurationCard,
  args: {
    tags: ['잔잔한', '빗소리'],
    title: '빗소리가 배경음이 되는 영화들',
    comment: '대사보다 소리와 화면으로 끌고 가는 작품만 골랐어요.',
    byline: '유레카 에디터 A · 연출·사운드',
    href: '#',
  },
} satisfies Meta<typeof CurationCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
