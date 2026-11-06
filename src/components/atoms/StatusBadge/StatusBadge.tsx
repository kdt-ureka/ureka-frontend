import type { HTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './StatusBadge.module.css';

export interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'danger' | 'warning' | 'success' | 'info' | 'neutral';
}

export function StatusBadge({ tone = 'neutral', className, ...rest }: StatusBadgeProps) {
  return <span className={cx(styles.badge, styles[tone], className)} {...rest} />;
}
