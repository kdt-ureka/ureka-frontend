import type { Ref } from 'react';
import { Dialog } from '../Dialog';
import styles from './BotCheckDialog.module.css';

export interface BotCheckDialogProps {
  open: boolean;
  /** 닫기·Esc. 확인을 그만둔다 */
  onClose: () => void;
  /** Turnstile 위젯을 그릴 자리. BotCheckHost가 넘긴다 */
  widgetRef?: Ref<HTMLDivElement>;
  title?: string;
}

/** 비회원 토큰을 받기 전 사람 확인 창. 위젯은 대부분 1초 안에 자동으로 통과하고 닫힌다 (auth#44) */
export function BotCheckDialog({ open, onClose, widgetRef, title = '사람인지 확인하고 있어요' }: BotCheckDialogProps) {
  return (
    <Dialog open={open} title={title} onClose={onClose} className={styles.modal}>
      <p className={styles.description}>잠시만 기다려 주세요. 확인이 끝나면 바로 이어집니다.</p>
      <div ref={widgetRef} className={styles.widget} data-testid="bot-check-widget" />
      <button type="button" className={styles.close} onClick={onClose}>
        취소
      </button>
    </Dialog>
  );
}
