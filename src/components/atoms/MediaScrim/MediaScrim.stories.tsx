import type { Meta, StoryObj } from '@storybook/react-vite';
import { MediaScrim } from './MediaScrim';

const meta = {
  title: 'Atoms/MediaScrim',
  component: MediaScrim,
} satisfies Meta<typeof MediaScrim>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** 영상(밝은 배경) 위에 얹은 모습 */
export const OverMedia: Story = {
  render: () => (
    <div
      style={{
        position: 'relative',
        height: 360,
        background: 'url(/assets/figma/content/still.webp) center / cover',
      }}
    >
      <MediaScrim style={{ position: 'absolute', inset: 'auto 0 0 0' }} />
    </div>
  ),
};
