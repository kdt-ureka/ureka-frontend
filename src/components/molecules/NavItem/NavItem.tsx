import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import styles from './NavItem.module.css';

export interface NavItemProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-current'> {
  /** 아이콘 이름(24px로 그린다) 또는 직접 만든 노드(유레카 로고 등) */
  icon: IconName | ReactNode;
  /** Figma State=Active */
  active?: boolean;
  /** Figma Right Icon: Active일 때 오른쪽 끝 더보기 등 (24px) */
  trailing?: ReactNode;
}

/** Figma Nav Item(7:2835). 사이드바 메뉴 · 아이콘 24 + Label/Large, Active는 surface/overlay + 굵게 */
export function NavItem({ icon, active = false, trailing, className, type = 'button', children, ...rest }: NavItemProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-current={active ? 'page' : undefined}
      className={cx(styles.item, active && styles.active, className)}
    >
      {typeof icon === 'string' ? <Icon name={icon as IconName} size="l" /> : icon}
      <span className={styles.label}>{children}</span>
      {trailing && <span className={styles.trailing}>{trailing}</span>}
    </button>
  );
}
