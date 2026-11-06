import type { Meta, StoryObj } from '@storybook/react-vite';
import { Poster } from './Poster';

const meta = {
  title: 'Atoms/Poster',
  component: Poster,
  args: { alt: '샘플 포스터' },
} satisfies Meta<typeof Poster>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
