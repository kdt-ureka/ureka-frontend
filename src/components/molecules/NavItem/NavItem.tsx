import type { ButtonHTMLAttributes } from 'react';
import { Icon, type IconName } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import styles from './NavItem.module.css';

export interface NavItemProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-current'> {
  icon: IconName;
  active?: boolean;
}

export function NavItem({ icon, active = false, className, type = 'button', children, ...rest }: NavItemProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-current={active ? 'page' : undefined}
      className={cx(styles.item, active && styles.active, className)}
    >
      <Icon name={icon} />
      {children}
    </button>
  );
}
