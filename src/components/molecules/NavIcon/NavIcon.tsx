import { Icon, type IconName } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import styles from './NavIcon.module.css';

export interface NavIconProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label' | 'aria-current'> {
  /** 아이콘 이름(24px로 그린다) 또는 직접 만든 노드(유레카 로고 등) */
  icon: IconName | ReactNode;
  label: string;
  active?: boolean;
}

/** Figma Nav Icon(7:2842). 접힌 사이드바의 메뉴 항목 */
export function NavIcon({ icon, label, active = false, className, type = 'button', ...rest }: NavIconProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      className={cx(styles.item, active && styles.active, className)}
    >
      {typeof icon === 'string' ? <Icon name={icon as IconName} size="l" /> : icon}
    </button>
  );
}
