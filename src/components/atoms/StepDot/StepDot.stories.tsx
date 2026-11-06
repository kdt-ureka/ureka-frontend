import type { Meta, StoryObj } from '@storybook/react-vite';
import { StepDot } from './StepDot';

const meta = {
  title: 'Atoms/StepDot',
  component: StepDot,
  args: { number: 2 },
} satisfies Meta<typeof StepDot>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Current: Story = { args: { state: 'current' } };
export const Done: Story = { args: { state: 'done' } };
