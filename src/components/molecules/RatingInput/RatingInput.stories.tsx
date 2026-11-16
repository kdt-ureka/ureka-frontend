import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { RatingInput } from './RatingInput';

const meta = {
  title: 'Molecules/RatingInput',
  component: RatingInput,
} satisfies Meta<typeof RatingInput>;

export default meta;
type Story = StoryObj<typeof meta>;

const VALUES = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

/** Figma Value 전체 (0~5, 0.5 단위 11종) */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 12 }}>
      {VALUES.map((value) => (
        <div key={value} style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <span style={{ width: 32 }}>{value}</span>
          <RatingInput value={value} label={`별점 ${value}`} />
        </div>
      ))}
    </div>
  ),
};

export const Default: Story = {};
export const Three: Story = { args: { value: 3 } };
export const ThreeAndHalf: Story = { args: { value: 3.5 } };
export const Five: Story = { args: { value: 5 } };

function Stateful({ allowHalf }: { allowHalf?: boolean }) {
  const [value, setValue] = useState(0);
  return <RatingInput value={value} allowHalf={allowHalf} onChange={setValue} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
/** 별 왼쪽 절반을 누르거나 화살표 키로 0.5씩 바꾼다 */
export const InteractiveHalf: Story = { render: () => <Stateful allowHalf /> };
