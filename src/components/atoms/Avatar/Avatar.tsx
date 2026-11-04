import { cx } from '@/lib/cx';
import styles from './Avatar.module.css';

export interface AvatarProps {
  name: string;
  className?: string;
}

/** 사이드바 프로필의 이니셜 영역 */
export function Avatar({ name, className }: AvatarProps) {
  return (
    <span aria-hidden="true" className={cx(styles.avatar, className)}>
      {name[0]}
    </span>
  );
}
