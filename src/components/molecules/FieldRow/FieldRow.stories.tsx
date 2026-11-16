import type { Meta, StoryObj } from '@storybook/react-vite';
import { FieldRow } from './FieldRow';

const meta = {
  title: 'Molecules/FieldRow',
  component: FieldRow,
  args: { label: '항목', value: '값' },
  decorators: [
    (Story) => (
      <div style={{ width: 440 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FieldRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const LongValue: Story = {
  args: { label: '확인된 영향', value: '일부 사용자가 추천 결과를 받지 못하고 있습니다. 재시도하면 정상 응답을 받는 경우가 있습니다.' },
};
