import { Icon } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import styles from './RecentItem.module.css';

export interface RecentItemProps {
  label: string;
  /** Figma State=Active: 지금 보고 있는 대화 */
  active?: boolean;
  onSelect?: () => void;
  /** 넘기면 더보기 버튼(16px)을 보여준다 */
  onMore?: () => void;
}

/** Figma Recent Item(7:2847). 사이드바 ‘최근’ 대화 항목 · 한 줄 말줄임 · List Item(Trailing)과 같은 레이아웃 */
export function RecentItem({ label, active = false, onSelect, onMore }: RecentItemProps) {
  return (
    <div className={cx(styles.item, active && styles.active)}>
      <button type="button" className={styles.select} aria-current={active ? 'true' : undefined} onClick={onSelect}>
        {label}
      </button>
      {onMore && (
        <button type="button" className={styles.more} aria-label={`${label} 더보기`} onClick={onMore}>
          <Icon name="more" size="s" />
        </button>
      )}
    </div>
  );
}
