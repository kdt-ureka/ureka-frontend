import type { Meta, StoryObj } from '@storybook/react-vite';
import { RatingStar } from './RatingStar';

const meta = {
  title: 'Molecules/RatingStar',
  component: RatingStar,
} satisfies Meta<typeof RatingStar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma Fill 전체 (Empty / Half / Full) */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 8 }}>
      <RatingStar fill="empty" />
      <RatingStar fill="half" />
      <RatingStar fill="full" />
    </div>
  ),
};

export const Empty: Story = {};
export const Half: Story = { args: { fill: 'half' } };
export const Full: Story = { args: { fill: 'full' } };
