import type { Meta, StoryObj } from '@storybook/react-vite';
import { StepDot } from './StepDot';

const meta = {
  title: 'Atoms/StepDot',
  component: StepDot,
  args: { number: 1 },
} satisfies Meta<typeof StepDot>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma State 전체 (Done / Current / Upcoming) */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 24 }}>
      <StepDot number={1} state="done" />
      <StepDot number={1} state="current" />
      <StepDot number={1} state="upcoming" />
    </div>
  ),
};

export const Upcoming: Story = {};
export const Current: Story = { args: { state: 'current' } };
export const Done: Story = { args: { state: 'done' } };
