import { IconButton } from '@/components/atoms/IconButton';
import { PageItem } from '@/components/atoms/PageItem';
import styles from './Pagination.module.css';

const WINDOW = 5;

export interface PaginationProps {
  /** 1부터 시작 */
  page: number;
  total: number;
  onChange?: (page: number) => void;
}

export function Pagination({ page, total, onChange }: PaginationProps) {
  if (total <= 1) return null;
  const current = Number.isFinite(page) ? Math.min(Math.max(1, page), total) : 1;
  const start = Math.max(1, Math.min(current - Math.floor(WINDOW / 2), total - WINDOW + 1));
  const numbers = Array.from({ length: Math.min(WINDOW, total) }, (_, index) => start + index);
  return (
    <nav className={styles.pagination} aria-label="페이지 이동">
      <IconButton icon="chevron-left" label="이전 페이지" size="s" disabled={current <= 1} onClick={() => onChange?.(current - 1)} />
      {numbers.map((number) => (
        <PageItem key={number} number={number} selected={number === current} onClick={() => onChange?.(number)} />
      ))}
      <IconButton icon="chevron-right" label="다음 페이지" size="s" disabled={current >= total} onClick={() => onChange?.(current + 1)} />
    </nav>
  );
}
