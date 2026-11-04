import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import { Icon, type IconName } from '../Icon';
import styles from './IconButton.module.css';

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: IconName;
  /** 스크린리더용 이름. 아이콘만 있으므로 필수 */
  label: string;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'l' | 'm' | 's';
}

export function IconButton({ icon, label, variant = 'ghost', size = 'm', className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button {...rest} type={type} aria-label={label} className={cx(styles.button, styles[variant], styles[size], className)}>
      <Icon name={icon} size={size === 's' ? 's' : 'm'} />
    </button>
  );
}
