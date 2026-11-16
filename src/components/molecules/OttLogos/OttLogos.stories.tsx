import type { Meta, StoryObj } from '@storybook/react-vite';
import type { OttService } from '@/components/atoms/OttLogo';
import { OttLogos } from './OttLogos';

const meta = {
  title: 'Molecules/OttLogos',
  component: OttLogos,
  args: { services: ['netflix', 'tving', 'watcha'] },
} satisfies Meta<typeof OttLogos>;

export default meta;
type Story = StoryObj<typeof meta>;

const ALL: OttService[] = ['netflix', 'tving', 'coupangplay', 'disneyplus', 'wavve', 'watcha', 'laftel'];

/** Figma Count 1~7 전체 */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 12 }}>
      {ALL.map((_, index) => (
        <OttLogos key={index} services={ALL.slice(0, index + 1)} />
      ))}
    </div>
  ),
};

export const Default: Story = {};
export const All: Story = { args: { services: ALL } };
