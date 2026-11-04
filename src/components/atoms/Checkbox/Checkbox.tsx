import type { InputHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import { Icon } from '../Icon';
import styles from './Checkbox.module.css';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'size' | 'defaultChecked'> {
  onCheckedChange?: (checked: boolean) => void;
}

export function Checkbox({ checked = false, onCheckedChange, className, ...rest }: CheckboxProps) {
  return (
    <span className={cx(styles.box, checked && styles.checked, className)}>
      <input
        type="checkbox"
        className={styles.input}
        checked={checked}
        onChange={(event) => onCheckedChange?.(event.target.checked)}
        {...rest}
      />
      {checked && <Icon name="check" size="s" />}
    </span>
  );
}
