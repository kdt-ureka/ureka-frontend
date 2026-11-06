import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './FilterChip.module.css';

export interface FilterChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

export function FilterChip({ selected = false, className, type = 'button', ...rest }: FilterChipProps) {
  return <button {...rest} type={type} aria-pressed={selected} className={cx(styles.chip, selected && styles.selected, className)} />;
}
