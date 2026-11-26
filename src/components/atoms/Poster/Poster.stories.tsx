import type { Meta, StoryObj } from '@storybook/react-vite';
import { Poster } from './Poster';

const meta = {
  title: 'Atoms/Poster',
  component: Poster,
  args: { alt: '샘플 포스터' },
} satisfies Meta<typeof Poster>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 그림 주소가 없을 때. 필름 아이콘이 있는 빈 자리가 나온다 */
export const Default: Story = {};

export const WithImage: Story = { args: { src: '/assets/figma/home/poster-1.webp' } };

/** 주소는 있는데 그림을 못 불러올 때. 빈 자리로 바뀐다 */
export const BrokenImage: Story = { args: { src: '/assets/does-not-exist.webp' } };
