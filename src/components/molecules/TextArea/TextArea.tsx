import { useEffect, useId, useRef, useState, type TextareaHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './TextArea.module.css';

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helper?: string;
  error?: string;
  /** maxLength가 있을 때 글자 수 표시 (Figma의 Show Counter) */
  showCounter?: boolean;
  /** 서버가 HTML maxLength와 다른 단위로 셀 때 쓰는 글자 수 표시 */
  counter?: { length: number; maxLength: number };
  /** Figma의 State=Focused 모양을 포커스 없이 보여 줄 때만 쓴다 (스토리·시안 비교용) */
  focused?: boolean;
}

/** Figma Text Area(7:2748). Text Field와 같은 상태·토큰, 아래에 도움말 + 글자 수 */
export function TextArea({
  label,
  helper,
  error,
  showCounter = false,
  counter,
  focused = false,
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
    <div className={cx(styles.field, disabled && styles.disabled, className)}>
      {label && (
        <label className={styles.label} htmlFor={inputId}>
          {label}
          {required && <span className={styles.required}>*</span>}
        </label>
      )}
      <textarea
        {...rest}
        ref={inputRef}
        id={inputId}
        className={cx(styles.input, focused && styles.focused, hasError && styles.error)}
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
      <div className={cx(styles.footer, hasError && styles.errorText)}>
        {message && (
          <p id={messageId} className={styles.message}>
            {message}
          </p>
        )}
        {(counter || (showCounter && maxLength !== undefined)) && (
          <span className={styles.counter}>
            {counter?.length ?? length}/{counter?.maxLength ?? maxLength}
          </span>
        )}
      </div>
    </div>
  );
}
