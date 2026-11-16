import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { AccordionHeader } from './AccordionHeader';

const meta = {
  title: 'Molecules/AccordionHeader',
  component: AccordionHeader,
  args: { title: '콘텐츠 종류' },
  decorators: [(Story) => <div style={{ width: 503 }}>{Story()}</div>],
} satisfies Meta<typeof AccordionHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithCount: Story = { args: { count: '3개 선택' } };
export const Expanded: Story = { args: { expanded: true } };
export const Disabled: Story = { args: { disabled: true, count: '3개 선택' } };

/** Figma State 2종 × Show Count. Expanded는 바깥 컨테이너(surface/raised · border/strong) 안에 둔다 */
export const AllVariants: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 16 }}>
      <AccordionHeader {...args} />
      <AccordionHeader {...args} count="3개 선택" />
      {[undefined, '3개 선택'].map((count) => (
        <div
          key={String(count)}
          style={{
            border: '1px solid var(--color-border-strong)',
            borderRadius: 'var(--radius-md)',
            background: 'var(--color-surface-raised)',
          }}
        >
          <AccordionHeader {...args} count={count} expanded />
          <div style={{ padding: 20, color: 'var(--color-text-secondary)' }}>패널 내용</div>
        </div>
      ))}
    </div>
  ),
};

function Stateful() {
  const [expanded, setExpanded] = useState(false);
  return <AccordionHeader title="콘텐츠 종류" count="3개 선택" expanded={expanded} onToggle={() => setExpanded(!expanded)} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
