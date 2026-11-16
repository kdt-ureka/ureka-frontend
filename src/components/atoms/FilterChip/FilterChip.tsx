import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './FilterChip.module.css';

export interface FilterChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

/** Figma에는 없는 코드 전용 필터 칩. 모양은 Figma Chip Size=S(Default/Active)를 따른다 */
export function FilterChip({ selected = false, className, type = 'button', ...rest }: FilterChipProps) {
  return <button {...rest} type={type} aria-pressed={selected} className={cx(styles.chip, selected && styles.selected, className)} />;
}
