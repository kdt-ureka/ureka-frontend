import type { IconName } from '@/components/atoms/Icon';
import { StatusBadge } from '@/components/atoms/StatusBadge';
import { NavItem } from '@/components/molecules/NavItem';
import styles from './AdminSidebar.module.css';

export const ADMIN_MENU = [
  { key: 'alerts', label: '감지 알림', icon: 'bell' },
  { key: 'incidents', label: '장애 관리', icon: 'sliders' },
  // Figma Admin Sidebar(6206:22919): 회원 관리는 관리자·슈퍼관리자 공통(보기만), 관리자 계정은 슈퍼관리자만
  { key: 'members', label: '회원 관리', icon: 'user' },
  { key: 'accounts', label: '관리자 계정', icon: 'users' },
] as const satisfies ReadonlyArray<{ key: string; label: string; icon: IconName }>;

export type AdminPage = (typeof ADMIN_MENU)[number]['key'];

export interface AdminSidebarProps {
  page: AdminPage;
  environment?: string;
  canManageAccounts?: boolean;
  operator: string;
  onNavigate?: (page: AdminPage) => void;
}

/** Figma의 Admin Sidebar (7:3582) */
export function AdminSidebar({ page, environment, operator, canManageAccounts = false, onNavigate }: AdminSidebarProps) {
  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <span className={styles.logo}>ureka</span>
        <span className={styles.console}>관리자 콘솔</span>
        <StatusBadge tone={environment ? 'info' : 'neutral'}>{environment || '환경 미확인'}</StatusBadge>
      </div>
      <nav className={styles.menu} aria-label="관리자 메뉴">
        {ADMIN_MENU.filter((item) => item.key !== 'accounts' || canManageAccounts).map((item) => (
          <NavItem key={item.key} icon={item.icon} active={item.key === page} onClick={() => onNavigate?.(item.key)}>
            {item.label}
          </NavItem>
        ))}
      </nav>
      <div className={styles.operator}>
        <span className={styles.name}>{operator}</span>
        <span className={styles.caption}>시각 기준 KST</span>
      </div>
    </aside>
  );
}
