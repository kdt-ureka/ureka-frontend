import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import { Icon, type IconName } from '../Icon';
import styles from './Button.module.css';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'l' | 'm' | 's';
  leadingIcon?: IconName;
  trailingIcon?: IconName;
}

export function Button({
  variant = 'primary',
  size = 'm',
  leadingIcon,
  trailingIcon,
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={cx(styles.button, styles[variant], styles[size], className)} {...rest}>
      {leadingIcon && <Icon name={leadingIcon} size="s" />}
      {children}
      {trailingIcon && <Icon name={trailingIcon} size="s" />}
    </button>
  );
}

export interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'l' | 'm' | 's';
}

/** 외부로 나가는 링크를 버튼 모양으로 보여준다. 동작이 이동이면 button 대신 쓴다 */
export function ButtonLink({ variant = 'primary', size = 'm', className, children, ...rest }: ButtonLinkProps) {
  return (
    <a className={cx(styles.button, styles.link, styles[variant], styles[size], className)} {...rest}>
      {children}
    </a>
  );
}
