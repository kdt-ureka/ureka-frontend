import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { MediaScrubber, MediaScrubberThumb } from './MediaScrubber';

const meta = {
  title: 'Atoms/MediaScrubber',
  component: MediaScrubber,
  args: { value: 33 },
  decorators: [(Story) => <div style={{ width: 1300, maxWidth: '100%', padding: 16, background: '#000' }}>{Story()}</div>],
} satisfies Meta<typeof MediaScrubber>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Hover: Story = { args: { state: 'hover' } };
export const Dragging: Story = { args: { state: 'dragging' } };
export const Thumb: Story = { render: () => <MediaScrubberThumb /> };

/** Figma State 3종 */
export const AllVariants: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 16 }}>
      <MediaScrubber {...args} state="default" />
      <MediaScrubber {...args} state="hover" />
      <MediaScrubber {...args} state="dragging" />
    </div>
  ),
};

function Stateful() {
  const [value, setValue] = useState(33);
  return <MediaScrubber value={value} onSeek={setValue} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
