import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx } from '@/lib/cx';
import styles from './TextField.module.css';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** 생략하면 Figma의 Show Label=false. 이때 aria-label을 넘긴다 */
  label?: string;
  helper?: string;
  /** Figma의 State=Error. 값이 있으면 helper 대신 오류 문구를 보여준다 */
  error?: string;
  /** Figma의 Trailing Icon 슬롯 */
  trailing?: ReactNode;
}

/** react-hook-form의 register가 주는 ref를 input에 넘기려고 forwardRef를 쓴다 (React 18은 ref를 prop으로 받지 않는다) */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, helper, error, trailing, required, disabled, className, id, 'aria-describedby': describedBy, ...rest },
  ref,
) {
  const fallbackId = useId();
  const inputId = id ?? fallbackId;
  const hasError = Boolean(error);
  const message = error || helper;
  const messageId = `${inputId}-message`;
  return (
    <div className={cx(styles.field, className)}>
      {label && (
        <label className={styles.label} htmlFor={inputId}>
          {label}
          {required && <span className={styles.required}> *</span>}
        </label>
      )}
      <div className={cx(styles.control, hasError && styles.error, disabled && styles.disabled)}>
        <input
          {...rest}
          ref={ref}
          id={inputId}
          className={styles.input}
          required={required}
          disabled={disabled}
          aria-invalid={hasError}
          aria-describedby={cx(message && messageId, describedBy) || undefined}
        />
        {trailing}
      </div>
      {message && (
        <p id={messageId} className={cx(styles.message, hasError && styles.errorText)}>
          {message}
        </p>
      )}
    </div>
  );
});
