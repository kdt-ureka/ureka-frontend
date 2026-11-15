import { Icon } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import styles from './Avatar.module.css';

export interface AvatarProps {
  /** 첫 글자를 이니셜로 쓴다 (Figma Initial) */
  name: string;
  /** Figma Size: S 40 (사이드바) · M 56 (마이페이지 프로필 카드) · L 112 (프로필 수정) */
  size?: 's' | 'm' | 'l';
  /** Figma Edit: 오른쪽 위 연필 배지 */
  edit?: boolean;
  className?: string;
}

/** Figma Avatar(488:13). 사용자 프로필 이니셜 원형 · surface/raised · radius/full */
export function Avatar({ name, size = 's', edit = false, className }: AvatarProps) {
  return (
    <span aria-hidden="true" className={cx(styles.avatar, styles[size], className)}>
      {name[0]}
      {edit && (
        <span className={styles.badge}>
          <Icon name="pencil" size="s" />
        </span>
      )}
    </span>
  );
}
