import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { ApiError } from '@/app/api/ApiError';
import { logout } from '@/app/api/session';
import { Button } from '@/components/atoms/Button';
import { LoadError } from '@/features/shared/LoadError';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from 'zustand';
import { noticeStore } from '@/app/notice';
import { startSessionRestore, useSessionStatus } from '@/app/sessionBootstrap';
import { Snackbar } from '@/components/molecules/Snackbar';
import { StateView } from '@/components/molecules/StateView';
import { AdminSidebar } from '@/components/organisms/AdminSidebar';
import { adminSessionQuery } from './authApi';
import styles from './admin.module.css';

const NOTICE_MS = 4000;

function Notice() {
  const message = useStore(noticeStore, (state) => state.message);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => noticeStore.setState({ message: null }), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [message]);
  if (!message) return null;
  return (
    <div className={styles.notice}>
      <Snackbar message={message} />
    </div>
  );
}

export function AdminLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const status = useSessionStatus();
  const me = useQuery({ ...adminSessionQuery, enabled: status === 'member' });

  if (status === 'restoring') return <StateView kind="loading" />;
  if (status === 'unknown')
    return (
      <StateView
        kind="error"
        title="로그인 상태를 확인하지 못했어요"
        actionLabel="다시 시도"
        onAction={() => void startSessionRestore({ force: true })}
      />
    );
  if (status === 'guest') return <Navigate to="/admin/login" replace />;
  if (me.error instanceof ApiError && (me.error.status === 401 || me.error.status === 403)) {
    return <Navigate to="/admin/login" replace />;
  }
  if (me.isError) return <LoadError error={me.error} onRetry={() => void me.refetch()} />;
  if (!me.data) return <StateView kind="loading" />;
  if (me.data.passwordChangeRequired) {
    return pathname === '/admin/password' ? <Outlet /> : <Navigate to="/admin/password" replace />;
  }
  if (pathname === '/admin/password') return <Navigate to="/admin/alerts" replace />;
  if (pathname === '/admin/accounts' && me.data.admin.role !== 'SUPER_ADMIN') {
    return <Navigate to="/admin/alerts" replace />;
  }

  async function signOut() {
    await logout();
    void navigate('/admin/login', { replace: true });
  }
  if (pathname === '/admin' || pathname === '/admin/') return <Navigate to="/admin/alerts" replace />;

  return (
    <div className={styles.layout}>
      <AdminSidebar
        page={
          pathname === '/admin/accounts'
            ? 'accounts'
            : pathname === '/admin/members'
              ? 'members'
              : pathname.startsWith('/admin/incidents')
                ? 'incidents'
                : 'alerts'
        }
        canManageAccounts={me.data.admin.role === 'SUPER_ADMIN'}
        environment={import.meta.env.DEV ? '개발 환경' : undefined}
        operator={me.data.admin.name}
        onNavigate={(page) => void navigate(`/admin/${page}`)}
      />
      <main className={styles.main}>
        <div className={styles.adminToolbar}>
          <Button variant="tertiary" size="s" onClick={() => void signOut()}>
            로그아웃
          </Button>
        </div>
        <Outlet />
      </main>
      <Notice />
    </div>
  );
}
