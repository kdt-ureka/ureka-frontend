import type { Meta, StoryObj } from '@storybook/react-vite';
import { PageItem } from './PageItem';

const meta = {
  title: 'Atoms/PageItem',
  component: PageItem,
  args: { number: 1 },
} satisfies Meta<typeof PageItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = { args: { selected: true } };
