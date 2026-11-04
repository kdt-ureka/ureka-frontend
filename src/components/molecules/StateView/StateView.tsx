import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import styles from './StateView.module.css';

export interface StateViewProps {
  kind: 'loading' | 'empty' | 'error';
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** 화면 공통 로딩·빈 상태·오류 표시. 오류만 alert로 읽힌다 */
export function StateView({ kind, title, description, actionLabel, onAction }: StateViewProps) {
  if (kind === 'loading') {
    return (
      <div className={styles.view}>
        <Spinner />
      </div>
    );
  }
  return (
    <div className={styles.view} role={kind === 'error' ? 'alert' : undefined}>
      {title && <p className={styles.title}>{title}</p>}
      {description && <p className={styles.description}>{description}</p>}
      {actionLabel && (
        <Button variant="secondary" size="s" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
