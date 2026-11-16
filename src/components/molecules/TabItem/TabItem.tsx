import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './TabItem.module.css';

export interface TabItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

/** Figma Tab Item(7:2853). 밑줄 탭 항목. 부모 role=tablist와 키보드 동작은 TabList가 맡는다 */
export function TabItem({ selected = false, className, type = 'button', ...rest }: TabItemProps) {
  return (
    <button {...rest} type={type} role="tab" aria-selected={selected} className={cx(styles.tab, selected && styles.selected, className)} />
  );
}
