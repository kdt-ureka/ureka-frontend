import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@/components/atoms/Button';
import { OttWatchModal } from './OttWatchModal';

const meta = {
  title: 'Organisms/OttWatchModal',
  component: OttWatchModal,
  args: {
    open: true,
    options: [
      { id: 'tving', service: 'tving' },
      { id: 'netflix', service: 'netflix' },
    ],
    onSelect: () => {},
    onClose: () => {},
  },
} satisfies Meta<typeof OttWatchModal>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma 미리보기 Default */
export const Default: Story = {};
/** Figma 미리보기 Row Hover */
export const RowHover: Story = { args: { highlightedId: 'netflix' } };
export const Busy: Story = { args: { busy: true } };
export const ManyServices: Story = {
  args: {
    options: [
      { id: '1', service: 'netflix' },
      { id: '2', service: 'tving' },
      { id: '3', service: 'coupangplay' },
      { id: '4', service: 'disneyplus' },
    ],
  },
};

function Stateful() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>보러 가기</Button>
      <OttWatchModal
        open={open}
        options={[
          { id: 'tving', service: 'tving' },
          { id: 'netflix', service: 'netflix' },
        ]}
        onSelect={() => setOpen(false)}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
export const Interactive: Story = { render: () => <Stateful /> };
