import { Checkbox, type CheckboxProps } from '@/components/atoms/Checkbox';
import { cx } from '@/lib/cx';
import styles from './CheckboxField.module.css';

export interface CheckboxFieldProps extends CheckboxProps {
  label: string;
}

/** Figma Checkbox Field (7:2819). 체크박스 + 라벨(Label/15), 체크되면 라벨이 text/primary */
export function CheckboxField({ label, className, ...rest }: CheckboxFieldProps) {
  return (
    <label className={cx(styles.field, rest.checked && styles.checked, rest.disabled && styles.disabled, className)}>
      <Checkbox {...rest} />
      <span>{label}</span>
    </label>
  );
}
