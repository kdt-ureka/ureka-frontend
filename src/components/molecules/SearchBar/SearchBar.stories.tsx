import type { Meta, StoryObj } from '@storybook/react-vite';
import { SearchBar } from './SearchBar';

const meta = {
  title: 'Molecules/SearchBar',
  component: SearchBar,
  decorators: [(Story) => <div style={{ width: 1128, maxWidth: '100%' }}>{Story()}</div>],
} satisfies Meta<typeof SearchBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Focused: Story = { args: { focused: true, defaultValue: '인터스텔라' } };
export const Filled: Story = { args: { defaultValue: '인터스텔라' } };

/** Figma State 3종 */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 8 }}>
      <SearchBar />
      <SearchBar focused defaultValue="인터스텔라" />
      <SearchBar defaultValue="인터스텔라" />
    </div>
  ),
};
