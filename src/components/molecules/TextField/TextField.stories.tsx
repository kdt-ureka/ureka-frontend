import { Fragment, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Icon } from '@/components/atoms/Icon';
import { TextField } from './TextField';

const meta = {
  title: 'Molecules/TextField',
  component: TextField,
  args: { label: '라벨', placeholder: '입력값' },
  decorators: [(Story) => <div style={{ width: 448 }}>{Story()}</div>],
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { helper: '도움말' } };
export const Required: Story = { args: { required: true, helper: '도움말' } };
export const Helper: Story = { args: { label: '이메일', placeholder: 'name@example.com', helper: '인증 메일을 보내드려요' } };
export const Error: Story = { args: { defaultValue: '입력값', error: '도움말' } };
export const Disabled: Story = { args: { disabled: true, helper: '도움말' } };
export const Focused: Story = { args: { focused: true, defaultValue: '입력값', helper: '도움말' } };
export const Filled: Story = { args: { defaultValue: '입력값', helper: '도움말' } };
export const NoLabel: Story = { args: { label: undefined, 'aria-label': '라벨' } };
export const TrailingIcon: Story = { args: { helper: '도움말', trailing: <Icon name="eye" /> } };

/** Figma State 5종 × Trailing Icon 켜기/끄기 */
export const AllVariants: Story = {
  decorators: [(Story) => <div style={{ width: 'auto' }}>{Story()}</div>],
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 448px)', gap: 24 }}>
      {[false, true].map((withIcon) => (
        <Fragment key={String(withIcon)}>
          <TextField key={`d${withIcon}`} label="라벨" placeholder="입력값" helper="도움말" trailing={withIcon && <Icon name="eye" />} />
          <TextField
            key={`f${withIcon}`}
            label="라벨"
            defaultValue="입력값"
            helper="도움말"
            focused
            trailing={withIcon && <Icon name="eye" />}
          />
          <TextField key={`v${withIcon}`} label="라벨" defaultValue="입력값" helper="도움말" trailing={withIcon && <Icon name="eye" />} />
          <TextField key={`e${withIcon}`} label="라벨" defaultValue="입력값" error="도움말" trailing={withIcon && <Icon name="eye" />} />
          <TextField
            key={`x${withIcon}`}
            label="라벨"
            placeholder="입력값"
            helper="도움말"
            disabled
            required
            trailing={withIcon && <Icon name="eye" />}
          />
        </Fragment>
      ))}
    </div>
  ),
};

function Stateful() {
  const [value, setValue] = useState('');
  return (
    <TextField
      label="이메일"
      required
      value={value}
      error={value.includes('@') || !value ? undefined : '이메일 형식이 아니에요'}
      onChange={(event) => setValue(event.target.value)}
    />
  );
}
export const Interactive: Story = { render: () => <Stateful /> };
