import type { ButtonHTMLAttributes } from 'react';
import { Icon, type IconName } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import styles from './BottomNavItem.module.css';

export interface BottomNavItemProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-current'> {
  icon: IconName;
  label: string;
  /** Figma State=Active */
  active?: boolean;
}

/** Figma Bottom Nav Item(188:14). 모바일 하단 내비 항목 · 아이콘 24 + 글자. Default text/tertiary(Caption) · Active text/primary(Label/Small) */
export function BottomNavItem({ icon, label, active = false, className, type = 'button', ...rest }: BottomNavItemProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-current={active ? 'page' : undefined}
      className={cx(styles.item, active && styles.active, className)}
    >
      <Icon name={icon} size="l" />
      <span>{label}</span>
    </button>
  );
}
