import { IconButton } from '@/components/atoms/IconButton';
import { cx } from '@/lib/cx';
import styles from './RecentItem.module.css';

export interface RecentItemProps {
  label: string;
  active?: boolean;
  onSelect?: () => void;
  /** 넘기면 더보기 버튼을 보여준다 */
  onMore?: () => void;
}

export function RecentItem({ label, active = false, onSelect, onMore }: RecentItemProps) {
  return (
    <div className={cx(styles.item, active && styles.active)}>
      <button type="button" className={styles.select} aria-current={active ? 'true' : undefined} onClick={onSelect}>
        {label}
      </button>
      {onMore && <IconButton icon="more" label={`${label} 더보기`} size="s" onClick={onMore} />}
    </div>
  );
}
