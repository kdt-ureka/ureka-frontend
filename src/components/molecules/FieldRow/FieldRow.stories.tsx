import type { Meta, StoryObj } from '@storybook/react-vite';
import { FieldRow } from './FieldRow';

const meta = {
  title: 'Molecules/FieldRow',
  component: FieldRow,
  args: { label: '서비스', value: '채팅' },
} satisfies Meta<typeof FieldRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
