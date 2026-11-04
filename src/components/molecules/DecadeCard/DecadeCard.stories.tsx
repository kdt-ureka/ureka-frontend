import type { Meta, StoryObj } from '@storybook/react-vite';
import { DecadeCard } from './DecadeCard';

const meta = {
  title: 'Molecules/DecadeCard',
  component: DecadeCard,
  args: { title: '2020년대', examples: '예) 작품명 · 작품명' },
} satisfies Meta<typeof DecadeCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = { args: { selected: true } };
export const OnboardingEra: Story = {
  args: {
    title: '2020년대',
    examples: '예) 오징어 게임, 더 글로리',
    posters: ['/assets/figma/onboarding/era-2020-a.webp', '/assets/figma/onboarding/era-2020-b.webp'],
  },
};
