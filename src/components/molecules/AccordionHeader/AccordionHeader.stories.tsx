import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { AccordionHeader } from './AccordionHeader';

const meta = {
  title: 'Molecules/AccordionHeader',
  component: AccordionHeader,
  args: { title: '콘텐츠 종류', count: '3개 선택' },
} satisfies Meta<typeof AccordionHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Expanded: Story = { args: { expanded: true } };

function Stateful() {
  const [expanded, setExpanded] = useState(false);
  return <AccordionHeader title="콘텐츠 종류" count="3개 선택" expanded={expanded} onToggle={() => setExpanded(!expanded)} />;
}
export const Interactive: Story = { render: () => <Stateful /> };
