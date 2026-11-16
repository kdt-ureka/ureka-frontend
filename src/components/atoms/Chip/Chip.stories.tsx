import type { Meta, StoryObj } from '@storybook/react-vite';
import { Chip, type ChipSize } from './Chip';

const meta = {
  title: 'Atoms/Chip',
  component: Chip,
  args: { children: '액션' },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

const SIZES: ChipSize[] = ['l', 'm', 's'];
const STATES = [
  { label: 'Default', props: {} },
  { label: 'Active', props: { state: 'active' } },
  { label: 'Disabled', props: { disabled: true } },
  { label: 'Excluded (코드 전용)', props: { state: 'excluded' } },
] as const;
const LEADINGS = [
  { label: 'Leading None', props: {} },
  { label: 'Leading Icon', props: { leadingIcon: true } },
  { label: 'Leading Logo', props: { ott: 'netflix' } },
  { label: 'Trailing Icon', props: { trailingIcon: true } },
] as const;

/** Figma State × Size × Leading 전체 (Trailing Icon 포함) */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 24 }}>
      {LEADINGS.map((leading) => (
        <section key={leading.label} style={{ display: 'grid', gap: 12 }}>
          <strong>{leading.label}</strong>
          {SIZES.map((size) => (
            <div key={size} style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              {STATES.map((state) => (
                <Chip key={state.label} size={size} {...leading.props} {...state.props}>
                  칩
                </Chip>
              ))}
            </div>
          ))}
        </section>
      ))}
    </div>
  ),
};

export const Default: Story = {};
export const Selected: Story = { args: { state: 'selected' } };
export const SelectedWithCheck: Story = { args: { state: 'selected', showCheck: true } };
export const Disabled: Story = { args: { disabled: true } };
export const Excluded: Story = { args: { state: 'excluded' } };
export const WithOtt: Story = { args: { ott: 'netflix', children: '넷플릭스' } };
export const WithLeadingIcon: Story = { args: { leadingIcon: 'sparkle' } };
export const WithTrailingIcon: Story = { args: { trailingIcon: 'close' } };
export const Large: Story = { args: { size: 'l' } };
export const Small: Story = { args: { size: 's' } };
