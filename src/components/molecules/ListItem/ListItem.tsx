import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import styles from './ListItem.module.css';

export interface ListItemProps {
  label: string;
  /** 아이콘 이름(16px로 그린다) 또는 직접 만든 노드 */
  icon?: IconName | ReactNode;
  /** Figma Icon Position: Leading(앞쪽) / Trailing(뒤쪽 고정) */
  iconPosition?: 'leading' | 'trailing';
  /** 넘기면 항목 전체가 버튼이 된다 */
  onClick?: () => void;
  className?: string;
}

/** Figma List Item(7:2071). 아이콘을 바꿀 수 있는 목록 항목 프리미티브. 상태별 색은 쓰는 쪽에서 className으로 지정한다 */
export function ListItem({ label, icon = 'close', iconPosition = 'leading', onClick, className }: ListItemProps) {
  const iconNode = typeof icon === 'string' ? <Icon name={icon as IconName} size="s" /> : icon;
  const content = (
    <>
      {iconPosition === 'leading' && <span className={styles.icon}>{iconNode}</span>}
      <span className={styles.label}>{label}</span>
      {iconPosition === 'trailing' && <span className={styles.icon}>{iconNode}</span>}
    </>
  );
  if (onClick) {
    return (
      <button type="button" className={cx(styles.item, styles.button, className)} onClick={onClick}>
        {content}
      </button>
    );
  }
  return <div className={cx(styles.item, className)}>{content}</div>;
}
