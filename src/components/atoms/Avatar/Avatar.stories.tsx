import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar } from './Avatar';

const meta = {
  title: 'Atoms/Avatar',
  component: Avatar,
  args: { name: '원' },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Medium: Story = { args: { size: 'm' } };
export const Large: Story = { args: { size: 'l' } };
export const Edit: Story = { args: { size: 'l', edit: true } };

/** Figma Size S/M/L × Edit 끄기/켜기 */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 24 }}>
      {[false, true].map((edit) => (
        <div key={String(edit)} style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <Avatar name="원" size="s" edit={edit} />
          <Avatar name="원" size="m" edit={edit} />
          <Avatar name="원" size="l" edit={edit} />
        </div>
      ))}
    </div>
  ),
};
