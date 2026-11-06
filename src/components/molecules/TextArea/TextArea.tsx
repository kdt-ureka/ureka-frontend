import { useEffect, useId, useRef, useState, type TextareaHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './TextArea.module.css';

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helper?: string;
  error?: string;
  /** maxLength가 있을 때 글자 수 표시 (Figma의 Show Counter) */
  showCounter?: boolean;
}

export function TextArea({
  label,
  helper,
  error,
  showCounter = false,
  required,
  disabled,
  maxLength,
  value,
  defaultValue,
  onChange,
  className,
  id,
  'aria-describedby': describedBy,
  ...rest
}: TextAreaProps) {
  const fallbackId = useId();
  const inputId = id ?? fallbackId;
  const hasError = Boolean(error);
  const message = error || helper;
  const [typedLength, setTypedLength] = useState(String(defaultValue ?? '').length);
  const length = value === undefined ? typedLength : String(value).length;
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;
    const handleReset = () => setTypedLength(String(defaultValue ?? '').length);
    form.addEventListener('reset', handleReset);
    return () => form.removeEventListener('reset', handleReset);
  }, [defaultValue]);
  const messageId = `${inputId}-message`;
  return (
    <div className={cx(styles.field, className)}>
      {label && (
        <label className={styles.label} htmlFor={inputId}>
          {label}
          {required && <span className={styles.required}> *</span>}
        </label>
      )}
      <textarea
        {...rest}
        ref={inputRef}
        id={inputId}
        className={cx(styles.input, hasError && styles.error)}
        required={required}
        disabled={disabled}
        maxLength={maxLength}
        value={value}
        defaultValue={defaultValue}
        onChange={(event) => {
          setTypedLength(event.target.value.length);
          onChange?.(event);
        }}
        aria-invalid={hasError}
        aria-describedby={cx(message && messageId, describedBy) || undefined}
      />
      <div className={styles.footer}>
        {message && (
          <p id={messageId} className={cx(styles.message, hasError && styles.errorText)}>
            {message}
          </p>
        )}
        {showCounter && maxLength !== undefined && (
          <span className={styles.counter}>
            {length}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
}
