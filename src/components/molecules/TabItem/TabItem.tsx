import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './TabItem.module.css';

export interface TabItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

export function TabItem({ selected = false, className, type = 'button', ...rest }: TabItemProps) {
  return (
    <button {...rest} type={type} role="tab" aria-selected={selected} className={cx(styles.tab, selected && styles.selected, className)} />
  );
}
