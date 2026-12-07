import { Link } from 'react-router-dom';
import { useId, useRef, useState, type ReactNode } from 'react';
import type { IconName } from '@/components/atoms/Icon';
import { Avatar } from '@/components/atoms/Avatar';
import { BrandLogo } from '@/components/atoms/BrandLogo';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { IconButton } from '@/components/atoms/IconButton';
import { Tooltip } from '@/components/atoms/Tooltip';
import { NavIcon } from '@/components/molecules/NavIcon';
import { NavItem } from '@/components/molecules/NavItem';
import { RecentItem } from '@/components/molecules/RecentItem';
import { SidebarToggle } from '@/components/molecules/SidebarToggle';
import { FULL_SYMBOL } from '@/components/atoms/BrandLogo/logoPaths';
import { cx } from '@/lib/cx';
import { RecentActionsMenu, type RecentAction } from './RecentActionsMenu';
import styles from './Sidebar.module.css';

export const SIDEBAR_MENU = [
  { key: 'home', label: '홈', icon: 'home' },
  { key: 'persona', label: '유레카!', icon: 'sparkle' },
  { key: 'shorts', label: '발견', icon: 'play' },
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
  /** Figma Sidebar New Chat: 최근 대화 위 ‘새로운 대화’. 넘기면 보인다 */
  onNewChat?: () => void;
  /** 더보기 메뉴의 채팅방 이름 수정. 넘기면 더보기 버튼이 보인다 */
  onRenameRecent?: (id: string, title: string) => void;
  /** 더보기 메뉴의 채팅 삭제(확인 창은 쓰는 쪽이 띄운다) */
  onDeleteRecent?: (id: string) => void;
  /** 유레카! 메뉴의 다시 설정 버튼. 유레카 AI를 만든 회원에게만 넘긴다 */
  onResetPersona?: () => void;
  onLogout?: () => void;
}

const RESET_LABEL = '유레카AI 다시 설정하기';

/** Figma icon/logo: 유레카 번개 심볼(24 상자 안 18×16.3), brand/primary */
function EurekaMark() {
  return (
    <svg className={styles.eurekaMark} width={24} height={24} viewBox="-8.5 -7.75 52.07 47.5" aria-hidden="true" focusable="false">
      <path d={FULL_SYMBOL} fill="currentColor" />
    </svg>
  );
}

/** Figma Nav Item · Type=Emphasis. 다른 화면에서는 Default(마우스를 올리면 빛이 지나가며 Hover로 바뀜), 유레카 화면에서는 Active + 다시 설정 */
function EurekaNavItem({
  label,
  active,
  onClick,
  onReset,
}: {
  label: string;
  active: boolean;
  onClick?: () => void;
  onReset?: () => void;
}) {
  const tooltipId = useId();
  const resetRef = useRef<HTMLSpanElement>(null);
  const [tip, setTip] = useState<{ top: number; left: number } | null>(null);
  const showTip = () => {
    const rect = resetRef.current?.getBoundingClientRect();
    // Figma: 다시 설정 버튼 오른쪽 끝에서 27px 오른쪽, 세로 가운데
    if (rect) setTip({ top: rect.top + rect.height / 2, left: rect.right + 27 });
  };
  const reset = active && onReset;
  return (
    <div className={cx(styles.eureka, active && styles.eurekaActive)}>
      <button type="button" className={styles.eurekaButton} aria-current={active ? 'page' : undefined} onClick={onClick}>
        {!active && <span className={styles.sweep} aria-hidden="true" />}
        <EurekaMark />
        <span className={styles.eurekaLabel}>{label}</span>
      </button>
      {reset && (
        <>
          <span ref={resetRef} className={styles.reset}>
            <IconButton
              icon="sliders"
              label={RESET_LABEL}
              size="s"
              className={styles.resetButton}
              aria-describedby={tip ? tooltipId : undefined}
              onClick={onReset}
              onMouseEnter={showTip}
              onMouseLeave={() => setTip(null)}
              onFocus={showTip}
              onBlur={() => setTip(null)}
            />
          </span>
          {tip && (
            <Tooltip
              id={tooltipId}
              label={RESET_LABEL}
              placement="right"
              className={styles.resetTip}
              style={{ top: tip.top, left: tip.left }}
            />
          )}
        </>
      )}
    </div>
  );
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
  onNewChat,
  onRenameRecent,
  onDeleteRecent,
  onResetPersona,
  onLogout,
}: SidebarProps) {
  const showRecents = account === 'member' && !collapsed;
  const [menuId, setMenuId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const manageable = Boolean(onRenameRecent || onDeleteRecent);
  const enabledActions: RecentAction[] = [
    ...(onRenameRecent ? (['rename'] as const) : []),
    ...(onDeleteRecent ? (['delete'] as const) : []),
  ];
  const menuItem = recents.find((recent) => recent.id === menuId);
  const runAction = (id: string, action: RecentAction) => {
    setMenuId(null);
    if (action === 'rename') setEditingId(id);
    if (action === 'delete') onDeleteRecent?.(id);
  };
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
          if (item.key === 'persona' && !collapsed) {
            return (
              <EurekaNavItem
                key={item.key}
                label={item.label}
                active={item.key === page}
                onClick={() => onNavigate?.(item.key)}
                onReset={onResetPersona}
              />
            );
          }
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
      {showRecents && (onNewChat || recentsFailed || recents.length > 0) && (
        <div className={styles.recentArea}>
          {onNewChat && (
            <button type="button" className={styles.newChat} onClick={onNewChat}>
              <Icon name="plus" size="s" />
              새로운 대화
            </button>
          )}
          {recentsFailed && (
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
          {!recentsFailed && recents.length > 0 && (
            <section className={styles.recent} aria-label="최근 대화">
              <h2 className={styles.sectionTitle}>최근 대화</h2>
              {recents.map((recent) => (
                <RecentItem
                  key={recent.id}
                  label={recent.title}
                  active={recent.id === activeRecentId}
                  onSelect={() => onSelectRecent?.(recent.id)}
                  onMore={
                    // Figma Recent Item: 더보기는 State=Active(지금 보고 있는 대화)에만 있다
                    manageable && recent.id === activeRecentId
                      ? () => setMenuId((current) => (current === recent.id ? null : recent.id))
                      : undefined
                  }
                  menuOpen={recent.id === menuId}
                  moreRef={recent.id === menuId ? moreRef : undefined}
                  editing={recent.id === editingId}
                  onRename={(value) => {
                    setEditingId(null);
                    onRenameRecent?.(recent.id, value);
                  }}
                  onRenameCancel={() => setEditingId(null)}
                />
              ))}
            </section>
          )}
        </div>
      )}
      {menuItem && (
        <RecentActionsMenu
          anchorRef={moreRef}
          label={menuItem.title}
          enabled={enabledActions}
          onAction={(action) => runAction(menuItem.id, action)}
          onClose={() => setMenuId(null)}
        />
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
