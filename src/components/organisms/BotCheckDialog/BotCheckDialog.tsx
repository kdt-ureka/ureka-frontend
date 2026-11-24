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

/** 사람 확인 창. Cloudflare가 체크가 필요하다고 할 때만 뜬다. 대부분의 사용자는 이 창을 보지 않는다 (auth#44) */
export function BotCheckDialog({ open, onClose, widgetRef, title = '사람인지 확인해 주세요' }: BotCheckDialogProps) {
  return (
    <Dialog open={open} title={title} onClose={onClose} className={styles.modal}>
      <p className={styles.description}>아래 칸을 눌러 확인하면 바로 이어집니다.</p>
      <div ref={widgetRef} className={styles.widget} data-testid="bot-check-widget" />
      <button type="button" className={styles.close} onClick={onClose}>
        취소
      </button>
    </Dialog>
  );
}
