import type { FormEvent } from 'react';
import { Icon } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import styles from './ChatInput.module.css';

export interface ChatInputProps {
  value: string;
  placeholder?: string;
  sendLabel?: string;
  voiceLabel?: string;
  /** 답변을 받는 중. 입력은 살려 두고 전송만 막는다 */
  sending?: boolean;
  disabled?: boolean;
  className?: string;
  onChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  /** 마이크 버튼을 누를 때. 없으면 마이크 버튼을 그리지 않는다 */
  onVoice?: () => void;
}

/** Figma Chat Input(7:2794). AI 페르소나 추천 화면의 알약형 질문 입력창 · 마이크 + 전송 */
export function ChatInput({
  value,
  placeholder = '직접 말해도 돼요.  예) 퇴근하고 머리 안 쓰고 볼 거',
  sendLabel = '보내기',
  voiceLabel = '음성으로 입력',
  sending = false,
  disabled = false,
  className,
  onChange,
  onSubmit,
  onVoice,
}: ChatInputProps) {
  const trimmed = value.trim();
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (trimmed && !disabled && !sending) onSubmit?.(trimmed);
  };
  return (
    <form className={cx(styles.input, className)} onSubmit={handleSubmit}>
      <input
        className={styles.field}
        aria-label="메시지"
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange?.(event.target.value)}
      />
      <div className={styles.actions}>
        {onVoice && (
          <button type="button" className={styles.mic} aria-label={voiceLabel} disabled={disabled} onClick={onVoice}>
            <Icon name="mic" />
          </button>
        )}
        <button type="submit" className={styles.send} aria-label={sendLabel} disabled={disabled || sending || !trimmed}>
          <Icon name="arrow-up" />
        </button>
      </div>
    </form>
  );
}
