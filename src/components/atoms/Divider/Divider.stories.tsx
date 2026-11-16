import type { Meta, StoryObj } from '@storybook/react-vite';
import { Divider } from './Divider';

const meta = {
  title: 'Atoms/Divider',
  component: Divider,
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj<typeof meta>;

const TONES = ['subtle', 'default', 'strong'] as const;

/** Figma Orientation × Tone 전체 */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      {TONES.map((tone) => (
        <div key={tone} style={{ width: 240 }}>
          <Divider tone={tone} />
        </div>
      ))}
      {TONES.map((tone) => (
        <Divider key={tone} orientation="vertical" tone={tone} />
      ))}
    </div>
  ),
};

export const Default: Story = {};
export const Subtle: Story = { args: { tone: 'subtle' } };
export const Strong: Story = { args: { tone: 'strong' } };
export const Vertical: Story = { args: { orientation: 'vertical' } };
export const VerticalStrong: Story = { args: { orientation: 'vertical', tone: 'strong' } };
