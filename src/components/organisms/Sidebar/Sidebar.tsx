import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { IconName } from '@/components/atoms/Icon';
import { Avatar } from '@/components/atoms/Avatar';
import { BrandLogo } from '@/components/atoms/BrandLogo';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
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
  /** Figma의 Sidebar · Collapsed (80px) */
  collapsed?: boolean;
  account?: 'member' | 'guest';
  loginState?: { from: string };
  recents?: SidebarRecent[];
  activeRecentId?: string;
  /** 최근 대화를 불러오지 못했을 때. 빈 목록과 구분해 재시도를 보여준다 */
  recentsFailed?: boolean;
  onRetryRecents?: () => void;
  profile?: { name: string; subtitle: string };
  personaSettings?: ReactNode;
  onNavigate?: (page: SidebarPage) => void;
  onToggle?: () => void;
  onSelectRecent?: (id: string) => void;
  onManageRecent?: (id: string) => void;
  onLogout?: () => void;
}

/** Figma의 Sidebar(7:3011, 264px) / Sidebar · Collapsed(7:3204, 80px) */
export function Sidebar({
  page,
  hiddenPages = [],
  collapsed = false,
  account,
  loginState,
  recents = [],
  activeRecentId,
  recentsFailed = false,
  onRetryRecents,
  profile,
  personaSettings,
  onNavigate,
  onToggle,
  onSelectRecent,
  onManageRecent,
  onLogout,
}: SidebarProps) {
  const showRecents = account === 'member' && !collapsed;
  return (
    <aside className={cx(styles.sidebar, collapsed && styles.collapsed)}>
      <div className={styles.header}>
        {!collapsed && <BrandLogo className={styles.logo} />}
        <SidebarToggle label={collapsed ? '사이드바 펼치기' : '사이드바 접기'} onClick={onToggle} />
      </div>
      <nav className={styles.menu} aria-label="주 메뉴">
        {SIDEBAR_MENU.filter((item) => !hiddenPages.includes(item.key)).map((item) => {
          const unavailable = 'available' in item && item.available === false;
          const className = unavailable ? styles.unavailable : undefined;
          const title = unavailable ? '목적지 미확정' : undefined;
          const itemButton = collapsed ? (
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
          if (item.key !== 'persona' || !personaSettings) return itemButton;
          return (
            <div key={item.key} className={styles.personaRow}>
              {itemButton}
              {personaSettings}
            </div>
          );
        })}
      </nav>
      {showRecents && recentsFailed && (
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
      {showRecents && !recentsFailed && recents.length > 0 && (
        <section className={styles.recent} aria-label="최근 대화">
          <h2 className={styles.sectionTitle}>최근 대화</h2>
          {recents.map((recent) => (
            <RecentItem
              key={recent.id}
              label={recent.title}
              active={recent.id === activeRecentId}
              onSelect={() => onSelectRecent?.(recent.id)}
              onMore={onManageRecent && (() => onManageRecent(recent.id))}
            />
          ))}
        </section>
      )}
      {account === 'member' && profile && (
        <div className={styles.profile}>
          <Avatar name={profile.name} />
          {!collapsed && (
            <>
              <div className={styles.name}>
                <span className={styles.nickname}>{profile.name}</span>
                {/* Figma 7:3036에는 이름만 있다. 기존 화면이 넘기는 보조 문구는 지우지 않고 작게 둔다 */}
                {profile.subtitle && <span className={styles.subtitle}>{profile.subtitle}</span>}
              </div>
              <button type="button" className={styles.authLink} onClick={onLogout}>
                <Icon name="logout" />
                로그아웃
              </button>
            </>
          )}
        </div>
      )}
      {account === 'guest' && (
        <div className={cx(styles.profile, styles.guestAccount)}>
          {/* 접힌 상태에서도 글자를 남긴다. 아이콘만 있으면 비회원이 로그인 통로를 찾지 못한다 */}
          <Link to="/login" state={loginState} className={cx(styles.authLink, collapsed && styles.loginCompact)}>
            <span className={styles.loginIcon} aria-hidden="true" />
            로그인
          </Link>
        </div>
      )}
    </aside>
  );
}
