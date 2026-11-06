import { cx } from '@/lib/cx';
import styles from './Spinner.module.css';

export interface SpinnerProps {
  size?: 's' | 'm' | 'l';
  label?: string;
  className?: string;
}

export function Spinner({ size = 'm', label = '불러오는 중', className }: SpinnerProps) {
  return <span role="status" aria-label={label} className={cx(styles.spinner, styles[size], className)} />;
}
