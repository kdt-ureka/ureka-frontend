import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './Toggle.module.css';

export interface ToggleProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'children'> {
  on?: boolean;
  label: string;
  onChange?: (on: boolean) => void;
}

export function Toggle({ on = false, label, onChange, onClick, className, ...rest }: ToggleProps) {
  return (
    <button
      {...rest}
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={cx(styles.track, on && styles.on, className)}
      onClick={(event) => {
        onClick?.(event);
        onChange?.(!on);
      }}
    >
      <span className={styles.thumb} />
    </button>
  );
}
