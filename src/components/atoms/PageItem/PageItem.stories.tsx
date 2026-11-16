import type { Meta, StoryObj } from '@storybook/react-vite';
import { PageItem } from './PageItem';

const meta = {
  title: 'Atoms/PageItem',
  component: PageItem,
  args: { number: 1 },
} satisfies Meta<typeof PageItem>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma State 전체 (Default / Selected) */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 24 }}>
      <PageItem number={1} />
      <PageItem number={1} selected />
    </div>
  ),
};

export const Default: Story = {};
export const Selected: Story = { args: { selected: true } };
