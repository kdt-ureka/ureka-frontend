import type { HTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './Tooltip.module.css';

export interface TooltipProps extends HTMLAttributes<HTMLSpanElement> {
  label: string;
  /** Figma Placement: Top(대상 위, 꼬리 아래) · Bottom(대상 아래, 꼬리 위) · Right(대상 오른쪽, 꼬리 왼쪽) */
  placement?: 'top' | 'bottom' | 'right';
}

/**
 * Figma Tooltip(186:384). 높이 size/tooltip 32 · surface/overlay · radius/sm · Shadow/Small.
 * 모양만 그린다. 대상과 연결은 쓰는 쪽에서 id + aria-describedby로, 위치는 position으로 잡는다.
 */
export function Tooltip({ label, placement = 'top', className, ...rest }: TooltipProps) {
  return (
    <span role="tooltip" {...rest} className={cx(styles.tooltip, styles[placement], className)}>
      <span className={styles.bubble}>{label}</span>
      <span className={styles.arrow} aria-hidden="true" />
    </span>
  );
}
