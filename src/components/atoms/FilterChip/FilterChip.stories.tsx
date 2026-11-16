import type { Meta, StoryObj } from '@storybook/react-vite';
import { FilterChip } from './FilterChip';

const meta = {
  title: 'Atoms/FilterChip',
  component: FilterChip,
  args: { children: '최신순' },
} satisfies Meta<typeof FilterChip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma에 없는 코드 전용 부품. Chip S 모양을 따른다 */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 16 }}>
      <FilterChip>최신순</FilterChip>
      <FilterChip selected>최신순</FilterChip>
      <FilterChip disabled>최신순</FilterChip>
    </div>
  ),
};

export const Default: Story = {};
export const Selected: Story = { args: { selected: true } };
