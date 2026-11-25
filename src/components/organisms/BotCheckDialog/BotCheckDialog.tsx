import type { Ref } from 'react';
import { Spinner } from '@/components/atoms/Spinner';
import { Dialog } from '../Dialog';
import styles from './BotCheckDialog.module.css';

export interface BotCheckDialogProps {
  open: boolean;
  /** 닫기·Esc. 확인을 그만둔다 */
  onClose: () => void;
  /** Turnstile 위젯을 그릴 자리. BotCheckHost가 넘긴다 */
  widgetRef?: Ref<HTMLDivElement>;
  /** 체크박스가 그려지기 전. 몇 초 빈칸을 멈춘 것으로 오해하지 않게 안내한다 */
  loading?: boolean;
  title?: string;
}

/** 사람 확인 창. Cloudflare가 체크가 필요하다고 할 때만 뜬다. 대부분의 사용자는 이 창을 보지 않는다 (auth#44) */
export function BotCheckDialog({ open, onClose, widgetRef, loading = false, title = '사람인지 확인해 주세요' }: BotCheckDialogProps) {
  return (
    <Dialog open={open} title={title} onClose={onClose} className={styles.modal}>
      <p className={styles.description}>서비스 이용을 위해 간단한 확인이 필요합니다.</p>
      <div className={styles.widgetArea}>
        <div ref={widgetRef} className={styles.widget} data-testid="bot-check-widget" />
        {loading && (
          <div className={styles.loading}>
            <Spinner size="s" label="확인 칸 불러오는 중" />
            <span aria-hidden="true">불러오는 중…</span>
          </div>
        )}
      </div>
      <button type="button" className={styles.close} onClick={onClose}>
        취소
      </button>
    </Dialog>
  );
}
