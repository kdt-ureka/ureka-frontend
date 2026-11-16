import { Icon, type IconName } from '@/components/atoms/Icon';
import { PageItem } from '@/components/atoms/PageItem';
import styles from './Pagination.module.css';

const WINDOW = 5;

export interface PaginationProps {
  /** 1부터 시작 */
  page: number;
  total: number;
  onChange?: (page: number) => void;
}

function Arrow({ icon, label, disabled, onClick }: { icon: IconName; label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" className={styles.arrow} aria-label={label} disabled={disabled} onClick={onClick}>
      <Icon name={icon} size="m" />
    </button>
  );
}

/** Figma Pagination (7:3306). 이전·다음 36px 칸(아이콘 20) + Page Item 5개 */
export function Pagination({ page, total, onChange }: PaginationProps) {
  if (total <= 1) return null;
  const current = Number.isFinite(page) ? Math.min(Math.max(1, page), total) : 1;
  const start = Math.max(1, Math.min(current - Math.floor(WINDOW / 2), total - WINDOW + 1));
  const numbers = Array.from({ length: Math.min(WINDOW, total) }, (_, index) => start + index);
  return (
    <nav className={styles.pagination} aria-label="페이지 이동">
      <Arrow icon="chevron-left" label="이전 페이지" disabled={current <= 1} onClick={() => onChange?.(current - 1)} />
      {numbers.map((number) => (
        <PageItem key={number} number={number} selected={number === current} onClick={() => onChange?.(number)} />
      ))}
      <Arrow icon="chevron-right" label="다음 페이지" disabled={current >= total} onClick={() => onChange?.(current + 1)} />
    </nav>
  );
}
