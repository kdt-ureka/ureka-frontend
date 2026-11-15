import { IconButton } from '@/components/atoms/IconButton';
import { cx } from '@/lib/cx';
import styles from './TopAppBar.module.css';

export interface TopAppBarProps {
  /** 알림(평가) 버튼을 누를 때 */
  onNotification?: () => void;
  notificationLabel?: string;
  className?: string;
}

/** Figma Top App Bar(188:146). 모바일 상단 바 · 로고 + 알림(평가) 아이콘 버튼 48 · 높이 size/nav/top 56 (시안: 앱 화면에는 아직 붙이지 않았다) */
export function TopAppBar({ onNotification, notificationLabel = '평가 알림', className }: TopAppBarProps) {
  return (
    <header className={cx(styles.bar, className)}>
      <span className={styles.logo}>ureka</span>
      <IconButton icon="bell" label={notificationLabel} variant="ghost" size="m" className={styles.notification} onClick={onNotification} />
    </header>
  );
}
