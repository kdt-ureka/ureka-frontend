import { useEffect, useRef, useState } from 'react';
import { Icon, type IconName } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import styles from './Toast.module.css';

export const TOAST_DURATION_MS = 4000;

const ICONS = { success: 'check-circle', error: 'alert-circle', info: 'info' } as const satisfies Record<string, IconName>;

export interface ToastProps {
  message: string;
  /** Figma Type: Success / Error / Info */
  type?: keyof typeof ICONS;
  showIcon?: boolean;
  /** 이 시간(ms)이 지나면 사라진다. 0이면 계속 보인다 (스토리용) */
  duration?: number;
  /** 사라질 때 부른다. 목록에서 지우는 일은 쓰는 쪽이 한다 */
  onClose?: () => void;
  className?: string;
}

/**
 * Figma Toast(23:292). 잠시 나타났다 사라지는 짧은 한 줄 알림, 실행 버튼 없음.
 * 화면에 하나를 띄우는 단순 부품이다. 여러 개를 쌓는 전역 토스트 관리는 하지 않는다.
 */
export function Toast({ message, type = 'success', duration = TOAST_DURATION_MS, onClose, className, showIcon = true }: ToastProps) {
  const [visible, setVisible] = useState(true);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    setVisible(true);
    if (duration <= 0) return;
    const timer = setTimeout(() => {
      setVisible(false);
      closeRef.current?.();
    }, duration);
    return () => clearTimeout(timer);
  }, [message, duration]);
  if (!visible) return null;
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={cx(styles.toast, styles[type], className)}>
      {showIcon && <Icon name={ICONS[type]} className={styles.icon} />}
      <span>{message}</span>
    </div>
  );
}
