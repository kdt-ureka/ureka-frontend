import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

const meta = {
  title: 'Atoms/BrandLogo',
  component: BrandLogo,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof BrandLogo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma Logo 세트 전체: Type=Full / Symbol */
export const AllVariants: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 40, alignItems: 'center' }}>
      <BrandLogo type="full" />
      <BrandLogo type="symbol" />
    </div>
  ),
};
export const Full: Story = {};
export const SymbolOnly: Story = { args: { type: 'symbol' } };
