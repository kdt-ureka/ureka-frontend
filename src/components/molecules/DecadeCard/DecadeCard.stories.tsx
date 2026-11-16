import type { Meta, StoryObj } from '@storybook/react-vite';
import { DecadeCard } from './DecadeCard';

const meta = {
  title: 'Molecules/DecadeCard',
  component: DecadeCard,
  args: { title: '2020년대', examples: '예) 작품명 · 작품명' },
  decorators: [(Story) => <div style={{ width: 473 }}>{Story()}</div>],
} satisfies Meta<typeof DecadeCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const POSTERS: [string, string] = ['/assets/figma/onboarding/era-2020-a.webp', '/assets/figma/onboarding/era-2020-b.webp'];

/** Figma State 전체 (Default / Selected) */
export const AllVariants: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 16 }}>
      <DecadeCard {...args} posters={POSTERS} />
      <DecadeCard {...args} posters={POSTERS} selected />
    </div>
  ),
};

export const Default: Story = {};
export const Selected: Story = { args: { selected: true } };
export const OnboardingEra: Story = {
  args: {
    title: '2020년대',
    examples: '예) 오징어 게임, 더 글로리',
    posters: POSTERS,
  },
};
