import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ChipSize } from '../Chip';
import { ChipOption } from './ChipOption';

const meta = {
  title: 'Atoms/ChipOption',
  component: ChipOption,
  args: { children: '옵션' },
} satisfies Meta<typeof ChipOption>;

export default meta;
type Story = StoryObj<typeof meta>;

const SIZES: ChipSize[] = ['l', 'm', 's'];
const STATES = [
  { label: 'Default', props: {} },
  { label: 'Active', props: { state: 'active' } },
  { label: 'Disabled', props: { disabled: true } },
] as const;
const ICONS = [
  { label: '아이콘 없음', props: {} },
  { label: 'Leading Icon (기본 sparkle)', props: { leadingIcon: true } },
  { label: 'Trailing Icon', props: { trailingIcon: true } },
] as const;

/** Figma State × Size 전체 + Leading/Trailing Icon */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 24 }}>
      {ICONS.map((icon) => (
        <section key={icon.label} style={{ display: 'grid', gap: 12 }}>
          <strong>{icon.label}</strong>
          {SIZES.map((size) => (
            <div key={size} style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              {STATES.map((state) => (
                <ChipOption key={state.label} size={size} {...icon.props} {...state.props}>
                  칩
                </ChipOption>
              ))}
            </div>
          ))}
        </section>
      ))}
    </div>
  ),
};

export const Default: Story = {};
export const Active: Story = { args: { state: 'active' } };
export const Disabled: Story = { args: { disabled: true } };
export const WithLeadingIcon: Story = { args: { leadingIcon: true } };
export const Large: Story = { args: { size: 'l' } };
