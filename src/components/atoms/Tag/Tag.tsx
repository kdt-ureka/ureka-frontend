import type { HTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './Tag.module.css';

export function Tag({ className, ...rest }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cx(styles.tag, className)} {...rest} />;
}
