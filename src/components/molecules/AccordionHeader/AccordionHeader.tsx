import { Icon } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import styles from './AccordionHeader.module.css';

export interface AccordionHeaderProps {
  title: string;
  /** Figma의 Count. 예: 3개 선택 */
  count?: string;
  expanded?: boolean;
  onToggle?: () => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Figma Accordion Header(7:2897). Collapsed = 테두리 있는 한 줄 · Expanded = 바깥 컨테이너(surface/raised·border/strong) 안에서
 * 아래 패널과 함께 쓴다(컨테이너는 쓰는 쪽이 그린다). Count로 선택 개수 표시
 */
export function AccordionHeader({ title, count, expanded = false, onToggle, disabled, className }: AccordionHeaderProps) {
  return (
    <button
      type="button"
      aria-expanded={expanded}
      disabled={disabled}
      className={cx(styles.header, expanded && styles.expanded, className)}
      onClick={onToggle}
    >
      <span className={styles.title}>{title}</span>
      {count && <span className={styles.count}>{count}</span>}
      <Icon name="chevron-down" className={styles.chevron} />
    </button>
  );
}
