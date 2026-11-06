import { Checkbox, type CheckboxProps } from '@/components/atoms/Checkbox';
import { cx } from '@/lib/cx';
import styles from './CheckboxField.module.css';

export interface CheckboxFieldProps extends CheckboxProps {
  label: string;
}

export function CheckboxField({ label, className, ...rest }: CheckboxFieldProps) {
  return (
    <label className={cx(styles.field, className)}>
      <Checkbox {...rest} />
      <span>{label}</span>
    </label>
  );
}
