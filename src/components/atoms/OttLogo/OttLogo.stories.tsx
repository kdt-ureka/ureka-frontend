import type { Meta, StoryObj } from '@storybook/react-vite';
import { OTT_NAMES, OttLogo, type OttService } from './OttLogo';

const meta = {
  title: 'Atoms/OttLogo',
  component: OttLogo,
  args: { service: 'netflix' },
} satisfies Meta<typeof OttLogo>;

export default meta;
type Story = StoryObj<typeof meta>;

const SERVICES = Object.keys(OTT_NAMES) as OttService[];

/** Figma Service(7종) × Size(S 18 · M 32 · L 52) 전체 */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      {(['s', 'm', 'l'] as const).map((size) => (
        <div key={size} style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          {SERVICES.map((service) => (
            <OttLogo key={service} service={service} size={size} />
          ))}
        </div>
      ))}
    </div>
  ),
};

export const Default: Story = {};
export const Small: Story = { args: { size: 's' } };
export const Medium: Story = { args: { size: 'm', service: 'tving' } };
export const Large: Story = { args: { size: 'l', service: 'tving' } };
