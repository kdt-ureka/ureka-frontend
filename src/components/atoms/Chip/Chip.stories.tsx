import type { Meta, StoryObj } from '@storybook/react-vite';
import { Chip } from './Chip';

const meta = {
  title: 'Atoms/Chip',
  component: Chip,
  args: { children: '액션' },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = { args: { state: 'selected' } };
export const SelectedWithCheck: Story = { args: { state: 'selected', showCheck: true } };
export const Excluded: Story = { args: { state: 'excluded' } };
export const WithOtt: Story = { args: { ott: 'netflix', children: '넷플릭스' } };
export const Small: Story = { args: { size: 's' } };
