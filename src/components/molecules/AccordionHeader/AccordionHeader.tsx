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

export function AccordionHeader({ title, count, expanded = false, onToggle, disabled, className }: AccordionHeaderProps) {
  return (
    <button type="button" aria-expanded={expanded} disabled={disabled} className={cx(styles.header, className)} onClick={onToggle}>
      <span className={styles.title}>{title}</span>
      {count && <span className={styles.count}>{count}</span>}
      <Icon name={expanded ? 'chevron-up' : 'chevron-down'} />
    </button>
  );
}
