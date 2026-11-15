import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import { Icon } from '../Icon';
import styles from './DropdownChip.module.css';

export interface DropdownChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-expanded'> {
  /** Figma State=Open */
  open?: boolean;
  /** Figma State=Selected (값을 고른 뒤 닫힌 상태) */
  selected?: boolean;
}

/** Figma Dropdown Chip (7:2054). 높이 56, 오른쪽 chevron 18px */
export function DropdownChip({ open = false, selected = false, className, type = 'button', children, ...rest }: DropdownChipProps) {
  return (
    <button {...rest} type={type} aria-expanded={open} className={cx(styles.chip, (open || selected) && styles.highlighted, className)}>
      <span>{children}</span>
      <Icon name={open ? 'chevron-up' : 'chevron-down'} size="m" className={styles.chevron} />
    </button>
  );
}
