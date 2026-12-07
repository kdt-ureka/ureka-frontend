import { cx } from '@/lib/cx';
import styles from './Snackbar.module.css';

export interface SnackbarProps {
  message: string;
  shape?: 'default' | 'pill';
  /** 넘기면 되돌리기 같은 동작 버튼(Text Link Brand 모양)을 보여준다. 닫기·취소 대신 실제 동작 문구를 쓴다 */
  actionLabel?: string;
  onAction?: () => void;
}

/** Figma Snackbar(26:246). 알림 + 실행 버튼 1개. 표시 시간은 쓰는 쪽이 정한다(Figma 기준 6초) */
export function Snackbar({ message, actionLabel, onAction, shape = 'default' }: SnackbarProps) {
  return (
    <div role="status" className={cx(styles.snackbar, shape === 'pill' && styles.pill)}>
      <span className={styles.message}>{message}</span>
      {actionLabel && (
        <button type="button" className={styles.action} onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
