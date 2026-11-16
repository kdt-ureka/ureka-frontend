import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopAppBar } from './TopAppBar';

const meta = {
  title: 'Organisms/TopAppBar',
  component: TopAppBar,
  decorators: [(Story) => <div style={{ width: 375 }}>{Story()}</div>],
} satisfies Meta<typeof TopAppBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
