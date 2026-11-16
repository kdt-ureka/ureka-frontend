import type { Meta, StoryObj } from '@storybook/react-vite';
import { OttLinkRow } from './OttLinkRow';

const meta = {
  title: 'Molecules/OttLinkRow',
  component: OttLinkRow,
  args: { service: 'netflix' },
  decorators: [
    (Story) => (
      <div style={{ width: 446 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof OttLinkRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Hover: Story = { args: { highlighted: true } };
export const Disabled: Story = { args: { disabled: true } };

/** Figma State 2종 + 서비스 7종 */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <OttLinkRow service="netflix" />
      <OttLinkRow service="netflix" highlighted />
      <OttLinkRow service="tving" />
      <OttLinkRow service="coupangplay" />
      <OttLinkRow service="disneyplus" />
      <OttLinkRow service="wavve" />
      <OttLinkRow service="watcha" />
      <OttLinkRow service="laftel" />
    </div>
  ),
};
