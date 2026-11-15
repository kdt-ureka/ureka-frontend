import type { Meta, StoryObj } from '@storybook/react-vite';
import { Icon } from './Icon';
import { icons, type IconName } from './icons';

const meta = {
  title: 'Atoms/Icon',
  component: Icon,
  args: { name: 'search' },
  argTypes: { name: { control: 'select', options: Object.keys(icons) } },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

const NAMES = Object.keys(icons) as IconName[];
const SIZES = ['l', 'm', 's'] as const;

export const Default: Story = {};
export const Large: Story = { args: { size: 'l' } };
export const Small: Story = { args: { size: 's' } };
export const Circle: Story = { args: { circle: true } };
export const FilledStar: Story = { args: { name: 'star' } };
export const Like: Story = { args: { name: 'like' } };

/** Figma Icons 페이지: 아이콘마다 Size L/M/S × Circle false/true */
export const AllIcons: Story = {
  render: () => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
        gap: 16,
        color: 'var(--color-icon-primary)',
      }}
    >
      {NAMES.map((name) => (
        <div key={name} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ font: 'var(--font-caption)', color: 'var(--color-text-secondary)' }}>{name}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {SIZES.map((size) => (
              <Icon key={size} name={name} size={size} />
            ))}
            {SIZES.map((size) => (
              <Icon key={`c-${size}`} name={name} size={size} circle />
            ))}
          </div>
        </div>
      ))}
    </div>
  ),
};
