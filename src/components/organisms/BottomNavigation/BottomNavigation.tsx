import type { IconName } from '@/components/atoms/Icon';
import { BottomNavItem } from '@/components/molecules/BottomNavItem';
import { cx } from '@/lib/cx';
import styles from './BottomNavigation.module.css';

export interface BottomNavigationItem {
  key: string;
  label: string;
  icon: IconName;
}

/** Figma Bottom Navigation(188:145)의 5개 항목. 평가는 Top App Bar 종 아이콘으로 옮겨 여기 없다 */
export const BOTTOM_NAV_ITEMS: readonly BottomNavigationItem[] = [
  { key: 'home', label: '홈', icon: 'home' },
  { key: 'persona', label: 'AI 추천', icon: 'sparkle' },
  { key: 'shorts', label: '숏츠', icon: 'play' },
  { key: 'search', label: '검색', icon: 'search' },
  { key: 'mypage', label: '마이', icon: 'user' },
];

export interface BottomNavigationProps {
  /** 지금 화면의 항목 key (Figma Active) */
  active?: string;
  items?: readonly BottomNavigationItem[];
  onNavigate?: (key: string) => void;
  className?: string;
}

/** Figma Bottom Navigation(188:145). 모바일 하단 내비 · 높이 size/nav/bottom 64 · 위 테두리 border/subtle (시안: 앱 화면에는 아직 붙이지 않았다) */
export function BottomNavigation({ active, items = BOTTOM_NAV_ITEMS, onNavigate, className }: BottomNavigationProps) {
  return (
    <nav aria-label="주요 메뉴" className={cx(styles.nav, className)}>
      {items.map((item) => (
        <BottomNavItem
          key={item.key}
          className={styles.item}
          icon={item.icon}
          label={item.label}
          active={item.key === active}
          onClick={() => onNavigate?.(item.key)}
        />
      ))}
    </nav>
  );
}
