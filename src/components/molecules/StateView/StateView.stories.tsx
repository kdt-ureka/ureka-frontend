import type { Meta, StoryObj } from '@storybook/react-vite';
import { StateView } from './StateView';

const meta = {
  title: 'Molecules/StateView',
  component: StateView,
  args: { kind: 'empty', title: '검색 결과가 없어요' },
} satisfies Meta<typeof StateView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Loading: Story = { args: { kind: 'loading' } };
export const Empty: Story = {};
export const Error: Story = {
  args: { kind: 'error', title: '불러오지 못했어요', description: '잠시 후 다시 시도해 주세요.', actionLabel: '다시 시도' },
};
