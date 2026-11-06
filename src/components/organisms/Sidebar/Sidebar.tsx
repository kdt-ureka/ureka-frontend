import type { IconName } from '@/components/atoms/Icon';
import { Avatar } from '@/components/atoms/Avatar';
import { BrandLogo } from '@/components/atoms/BrandLogo';
import { Button } from '@/components/atoms/Button';
import { LogoutButton } from '@/components/molecules/LogoutButton';
import { NavIcon } from '@/components/molecules/NavIcon';
import { NavItem } from '@/components/molecules/NavItem';
import { RecentItem } from '@/components/molecules/RecentItem';
import { SidebarToggle } from '@/components/molecules/SidebarToggle';
import { cx } from '@/lib/cx';
import styles from './Sidebar.module.css';

export const SIDEBAR_MENU = [
  { key: 'home', label: '홈', icon: 'home' },
  { key: 'persona', label: 'AI 페르소나 추천', icon: 'sparkle' },
  { key: 'shorts', label: '숏츠', icon: 'play' },
  { key: 'search', label: '검색', icon: 'search' },
  { key: 'evaluation', label: '평가', icon: 'star-outline' },
  { key: 'mypage', label: '마이페이지', icon: 'user' },
] as const satisfies ReadonlyArray<{ key: string; label: string; icon: IconName; available?: boolean }>;

export type SidebarPage = (typeof SIDEBAR_MENU)[number]['key'];

export interface SidebarRecent {
  id: string;
  title: string;
}

export interface SidebarProps {
  page: SidebarPage;
  /** 메뉴에서 뺄 항목 */
  hiddenPages?: readonly SidebarPage[];
  /** Figma의 Sidebar · Collapsed */
  collapsed?: boolean;
  recents?: SidebarRecent[];
  activeRecentId?: string;
  /** 최근 대화를 불러오지 못했을 때. 빈 목록과 구분해 재시도를 보여준다 */
  recentsFailed?: boolean;
  onRetryRecents?: () => void;
  /** 없으면 비회원으로 보고 프로필 영역을 숨긴다 */
  profile?: { name: string; subtitle: string };
  onNavigate?: (page: SidebarPage) => void;
  onToggle?: () => void;
  onSelectRecent?: (id: string) => void;
  onLogout?: () => void;
  theme?: 'dark' | 'light';
  onThemeChange?: () => void;
}

export function Sidebar({
  page,
  hiddenPages = [],
  collapsed = false,
  recents = [],
  activeRecentId,
  recentsFailed = false,
  onRetryRecents,
  profile,
  onNavigate,
  onToggle,
  onSelectRecent,
  onLogout,
  theme = 'dark',
  onThemeChange,
}: SidebarProps) {
  return (
    <aside className={cx(styles.sidebar, collapsed && styles.collapsed)}>
      <div className={styles.header}>
        {!collapsed && <BrandLogo className={styles.logo} />}
        <SidebarToggle label={collapsed ? '사이드바 펼치기' : '사이드바 접기'} onClick={onToggle} />
      </div>
      {!collapsed && (
        <button
          type="button"
          className={styles.themeToggle}
          onClick={onThemeChange}
          aria-label={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
        >
          <span aria-hidden="true">{theme === 'dark' ? '☼' : '☾'}</span>
          {theme === 'dark' ? '라이트 모드' : '다크 모드'}
        </button>
      )}
      <nav className={styles.menu} aria-label="주 메뉴">
        {SIDEBAR_MENU.filter((item) => !hiddenPages.includes(item.key)).map((item) => {
          const unavailable = 'available' in item && item.available === false;
          const className = unavailable ? styles.unavailable : undefined;
          const title = unavailable ? '목적지 미확정' : undefined;
          return collapsed ? (
            <NavIcon
              key={item.key}
              icon={item.icon}
              label={item.label}
              title={title}
              active={item.key === page}
              disabled={unavailable}
              className={className}
              onClick={unavailable ? undefined : () => onNavigate?.(item.key)}
            />
          ) : (
            <NavItem
              key={item.key}
              icon={item.icon}
              title={title}
              active={item.key === page}
              disabled={unavailable}
              className={className}
              onClick={unavailable ? undefined : () => onNavigate?.(item.key)}
            >
              {item.label}
            </NavItem>
          );
        })}
      </nav>
      {!collapsed && recentsFailed && (
        <section className={styles.recent} aria-label="최근 대화">
          <h2 className={styles.sectionTitle}>최근 대화</h2>
          <p role="alert" className={styles.sectionTitle}>
            불러오지 못했어요.
          </p>
          <Button variant="ghost" size="s" onClick={onRetryRecents}>
            다시 불러오기
          </Button>
        </section>
      )}
      {!collapsed && !recentsFailed && recents.length > 0 && (
        <section className={styles.recent} aria-label="최근 대화">
          <h2 className={styles.sectionTitle}>최근 대화</h2>
          {recents.map((recent) => (
            <RecentItem
              key={recent.id}
              label={recent.title}
              active={recent.id === activeRecentId}
              onSelect={() => onSelectRecent?.(recent.id)}
            />
          ))}
        </section>
      )}
      {profile && (
        <div className={styles.profile}>
          <Avatar name={profile.name} />
          {!collapsed && (
            <>
              <div className={styles.name}>
                <span>{profile.name}</span>
                <span className={styles.subtitle}>{profile.subtitle}</span>
              </div>
              <LogoutButton onClick={onLogout} />
            </>
          )}
        </div>
      )}
    </aside>
  );
}
