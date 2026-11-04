import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import { Icon } from '../Icon';
import styles from './DropdownChip.module.css';

export interface DropdownChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-expanded'> {
  open?: boolean;
  selected?: boolean;
}

export function DropdownChip({ open = false, selected = false, className, type = 'button', children, ...rest }: DropdownChipProps) {
  return (
    <button {...rest} type={type} aria-expanded={open} className={cx(styles.chip, selected && styles.selected, className)}>
      {children}
      <Icon name={open ? 'chevron-up' : 'chevron-down'} size="s" />
    </button>
  );
}
