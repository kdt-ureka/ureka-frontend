import { Button } from '@/components/atoms/Button';
import styles from './Snackbar.module.css';

export interface SnackbarProps {
  message: string;
  /** 넘기면 되돌리기 같은 동작 버튼을 보여준다 */
  actionLabel?: string;
  onAction?: () => void;
}

export function Snackbar({ message, actionLabel, onAction }: SnackbarProps) {
  return (
    <div role="status" className={styles.snackbar}>
      <span>{message}</span>
      {actionLabel && (
        <Button variant="ghost" size="s" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
