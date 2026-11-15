import type { Meta, StoryObj } from '@storybook/react-vite';
import { TextLink } from './TextLink';

const meta = {
  title: 'Atoms/TextLink',
  component: TextLink,
  args: { children: '텍스트 링크', href: '#' },
} satisfies Meta<typeof TextLink>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma Text Link 세트 전체: Tone=Default / Brand */
export const AllVariants: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
      <TextLink {...args} tone="default" />
      <TextLink {...args} tone="brand" />
    </div>
  ),
};
export const Default: Story = {};
export const Brand: Story = { args: { tone: 'brand' } };
