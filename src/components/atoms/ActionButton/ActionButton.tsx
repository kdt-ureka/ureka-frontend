import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import { Icon, type IconName } from '../Icon';
import styles from './ActionButton.module.css';

export interface ActionButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: IconName;
  /** 아이콘 아래에 항상 보이는 이름 */
  label: string;
  /** Figma Type. outline은 한 영역에 1개만 쓰는 강조형 */
  variant?: 'default' | 'outline';
}

/**
 * Figma Action Button (96:298). 영상 위에서 보관·공유·상세 이동처럼 콘텐츠에 대한 행동을 할 때 쓴다.
 * 영상 위 기준이라 테마와 관계없이 다크 색으로 고정한다.
 */
export function ActionButton({ icon, label, variant = 'default', className, type = 'button', ...rest }: ActionButtonProps) {
  return (
    <button {...rest} type={type} data-theme="dark" className={cx(styles.button, styles[variant], className)}>
      <Icon className={styles.icon} name={icon} size="l" />
      <span className={styles.label}>{label}</span>
    </button>
  );
}
