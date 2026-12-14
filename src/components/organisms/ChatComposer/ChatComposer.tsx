import type { FormEvent } from 'react';
import { Icon } from '@/components/atoms/Icon';
import { TextField } from '@/components/molecules/TextField';
import styles from './ChatComposer.module.css';

/** Figma REC-003(3857:52464) 아래 안내 */
export const CHAT_DISCLAIMER = 'AI는 인물 등에 관한 정보 제공 시 실수를 할 수 있습니다.';

export interface ChatComposerProps {
  value: string;
  placeholder?: string;
  sendLabel?: string;
  voiceLabel?: string;
  /** 답변 스트리밍 중에는 true. 입력창은 살려 두어 포커스와 모바일 키보드를 유지한다 */
  sending?: boolean;
  /** 입력 자체를 막을 때만 쓴다. 예: 일일 한도 소진 */
  disabled?: boolean;
  /** 입력칸 아래 검증 안내 */
  error?: string;
  /** Figma의 Show Disclaimer */
  showDisclaimer?: boolean;
  onChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  /** 마이크 버튼을 누를 때. 없으면 마이크 버튼을 그리지 않는다 */
  onVoice?: () => void;
}

/**
 * Figma Chat Composer(7:2805). 하단 고정 확장형 채팅창.
 * 입력 + 마이크·전송, 구분선, 안내 문구. 배경 surface/default 85% + 배경 블러 20, 위쪽 두 모서리 radius/2xl.
 * 화면 CSS가 form > 입력 묶음(div) … 안내 문구(p) 순서에 기대므로 순서를 바꾸지 않는다.
 */
export function ChatComposer({
  value,
  placeholder = '메시지를 입력하세요',
  sendLabel = '보내기',
  voiceLabel = '음성으로 입력',
  sending = false,
  disabled = false,
  error,
  showDisclaimer = true,
  onChange,
  onSubmit,
  onVoice,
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
      <div className={styles.actions}>
        {onVoice && (
          <button type="button" className={styles.mic} aria-label={voiceLabel} disabled={disabled} onClick={onVoice}>
            <Icon name="mic" />
          </button>
        )}
        <button type="submit" className={styles.submit} aria-label={sendLabel} disabled={disabled || sending || !trimmed}>
          <Icon name="arrow-up" />
        </button>
      </div>
      {showDisclaimer && <p className={styles.disclaimer}>{CHAT_DISCLAIMER}</p>}
    </form>
  );
}
