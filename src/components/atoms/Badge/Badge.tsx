import type { HTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './Badge.module.css';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'brand' | 'neutral' | 'secondary';
}

/** Figma Badge (186:419). 누를 수 없는 짧은 정보 표시. 카드 위에 얹는 작은 표시 */
export function Badge({ tone = 'brand', className, ...rest }: BadgeProps) {
  return <span {...rest} className={cx(styles.badge, styles[tone], className)} />;
}
