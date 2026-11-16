import type { Meta, StoryObj } from '@storybook/react-vite';
import { Stepper } from './Stepper';

const meta = {
  title: 'Organisms/Stepper',
  component: Stepper,
  args: { current: 1 },
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma Current 전체 (1 / 2 / 3 / Done / Complete) */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 24, width: 368 }}>
      <Stepper current={1} />
      <Stepper current={2} />
      <Stepper current={3} />
      <Stepper current={4} />
      <Stepper current={4} complete />
    </div>
  ),
};

export const Default: Story = {};
export const Second: Story = { args: { current: 2 } };
export const Third: Story = { args: { current: 3 } };
export const Done: Story = { args: { current: 4 } };
export const Complete: Story = { args: { current: 4, complete: true } };
