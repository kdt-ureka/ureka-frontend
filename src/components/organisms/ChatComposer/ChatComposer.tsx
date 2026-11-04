import type { FormEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { TextField } from '@/components/molecules/TextField';
import styles from './ChatComposer.module.css';

export interface ChatComposerProps {
  value: string;
  placeholder?: string;
  sendLabel?: string;
  /** 답변 스트리밍 중에는 true. 입력창은 살려 두어 포커스와 모바일 키보드를 유지한다 */
  sending?: boolean;
  /** 입력 자체를 막을 때만 쓴다. 예: 일일 한도 소진 */
  disabled?: boolean;
  /** 입력칸 아래 검증 안내 */
  error?: string;
  onChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
}

/** HIFI의 Composer 프레임. 디자인시스템 페이지에는 없고 화면 프레임에만 있다 */
export function ChatComposer({
  value,
  placeholder = '메시지를 입력하세요',
  sendLabel = '보내기',
  sending = false,
  disabled = false,
  error,
  onChange,
  onSubmit,
}: ChatComposerProps) {
  const trimmed = value.trim();
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (trimmed && !disabled && !sending) onSubmit?.(trimmed);
  };
  return (
    <form className={styles.composer} onSubmit={handleSubmit}>
      <TextField
        className={styles.field}
        aria-label="메시지"
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        error={error}
        onChange={(event) => onChange?.(event.target.value)}
      />
      <Button type="submit" className={styles.submit} disabled={disabled || sending || !trimmed}>
        <Icon name="arrow-up" size="m" />
        <span className={styles.sendText}>{sendLabel}</span>
      </Button>
      <p className={styles.disclaimer}>AI 페르소나는 인물 등에 관한 정보 제공 시 실수를 할 수 있습니다.</p>
    </form>
  );
}
