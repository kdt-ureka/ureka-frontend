import type { Meta, StoryObj } from '@storybook/react-vite';
import { OttTile } from './OttTile';

const meta = {
  title: 'Molecules/OttTile',
  component: OttTile,
  args: { service: 'netflix' },
} satisfies Meta<typeof OttTile>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma Layout × State 전체 */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: '224px 240px', gap: 24, alignItems: 'start' }}>
      <OttTile service="netflix" />
      <OttTile service="netflix" selected />
      <OttTile service="tving" layout="horizontal" />
      <OttTile service="tving" layout="horizontal" selected />
    </div>
  ),
};

export const Default: Story = { decorators: [(Story) => <div style={{ width: 224 }}>{Story()}</div>] };
export const Selected: Story = { args: { selected: true }, decorators: [(Story) => <div style={{ width: 224 }}>{Story()}</div>] };
export const Horizontal: Story = { args: { layout: 'horizontal' }, decorators: [(Story) => <div style={{ width: 240 }}>{Story()}</div>] };
export const HorizontalSelected: Story = {
  args: { layout: 'horizontal', selected: true },
  decorators: [(Story) => <div style={{ width: 240 }}>{Story()}</div>],
};
