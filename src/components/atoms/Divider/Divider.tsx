import { cx } from '@/lib/cx';
import styles from './Divider.module.css';

export interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  tone?: 'subtle' | 'default' | 'strong';
  className?: string;
}

export function Divider({ orientation = 'horizontal', tone = 'default', className }: DividerProps) {
  return (
    <span role="separator" aria-orientation={orientation} className={cx(styles.divider, styles[orientation], styles[tone], className)} />
  );
}
