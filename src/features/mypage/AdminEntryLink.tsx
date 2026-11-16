import { adminRoutes } from '@/app/adminFeatures';
import { useSession } from '@/app/api/session';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { Icon } from '@/components/atoms/Icon';
import { hasAdminRole } from '@/features/auth/adminRole';
import styles from './MyPage.module.css';

export function AdminEntryLink() {
  const status = useSessionStatus();
  const accessToken = useSession((state) => state.accessToken);
  if (!adminRoutes.length || status !== 'member' || !hasAdminRole(accessToken)) return null;

  // 문서를 새로 요청해야 CN이 적용할 /admin 경로의 IP 제한도 거친다.
  return (
    <a className={styles.settingRow} href="/admin/incidents">
      <span>관리자</span>
      <Icon name="chevron-right" size="s" className={styles.chevron} />
    </a>
  );
}
