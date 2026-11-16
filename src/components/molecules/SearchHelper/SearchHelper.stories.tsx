import type { Meta, StoryObj } from '@storybook/react-vite';
import { SearchHelper } from './SearchHelper';

const meta = {
  title: 'Molecules/SearchHelper',
  component: SearchHelper,
} satisfies Meta<typeof SearchHelper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
