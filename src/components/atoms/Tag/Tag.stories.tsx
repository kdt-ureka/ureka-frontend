import type { Meta, StoryObj } from '@storybook/react-vite';
import { Tag } from './Tag';

const meta = {
  title: 'Atoms/Tag',
  component: Tag,
  args: { children: '스릴러' },
} satisfies Meta<typeof Tag>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma Tag는 변형이 하나다 */
export const Default: Story = {};
export const Several: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 8 }}>
      <Tag>태그</Tag>
      <Tag>스릴러</Tag>
      <Tag>2시간 이하</Tag>
    </div>
  ),
};
