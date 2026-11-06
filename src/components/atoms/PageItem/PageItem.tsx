import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './PageItem.module.css';

export interface PageItemProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label' | 'aria-current'> {
  number: number;
  selected?: boolean;
}

export function PageItem({ number, selected = false, className, type = 'button', ...rest }: PageItemProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-label={`${number}페이지`}
      aria-current={selected ? 'page' : undefined}
      className={cx(styles.item, selected && styles.selected, className)}
    >
      {number}
    </button>
  );
}
