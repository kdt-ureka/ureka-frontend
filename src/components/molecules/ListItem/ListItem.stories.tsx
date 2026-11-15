import type { Meta, StoryObj } from '@storybook/react-vite';
import { ListItem } from './ListItem';

const meta = {
  title: 'Molecules/ListItem',
  component: ListItem,
  args: { label: '라벨' },
  decorators: [(Story) => <div style={{ width: 216 }}>{Story()}</div>],
} satisfies Meta<typeof ListItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Leading: Story = {};
export const Trailing: Story = { args: { iconPosition: 'trailing' } };
export const Clickable: Story = { args: { icon: 'search', onClick: () => undefined } };

/** Figma Icon Position 2종 */
export const AllVariants: Story = {
  decorators: [(Story) => <div style={{ width: 'auto' }}>{Story()}</div>],
  render: (args) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 216px)', gap: 16 }}>
      <ListItem {...args} iconPosition="leading" />
      <ListItem {...args} iconPosition="trailing" />
    </div>
  ),
};
