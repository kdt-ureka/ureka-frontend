import type { HTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './StatusBadge.module.css';

export interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'danger' | 'warning' | 'success' | 'info' | 'neutral';
}

/** Figma Status Badge (7:3554). 색 점 + 상태 글자, 16% 배경 */
export function StatusBadge({ tone = 'neutral', className, children, ...rest }: StatusBadgeProps) {
  return (
    <span className={cx(styles.badge, styles[tone], className)} {...rest}>
      <span className={styles.dot} aria-hidden="true" />
      {children}
    </span>
  );
}
