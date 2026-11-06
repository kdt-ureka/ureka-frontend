import type { HTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './VisuallyHidden.module.css';

/** 화면에는 안 보이고 스크린리더만 읽는 텍스트 */
export function VisuallyHidden({ className, ...rest }: HTMLAttributes<HTMLSpanElement>) {
  return <span {...rest} className={cx(styles.hidden, className)} />;
}
