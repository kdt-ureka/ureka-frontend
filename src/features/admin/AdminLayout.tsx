import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from 'zustand';
import { noticeStore } from '@/app/notice';
import { returnState } from '@/app/returnPath';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { Snackbar } from '@/components/molecules/Snackbar';
import { StateView } from '@/components/molecules/StateView';
import { AdminSidebar } from '@/components/organisms/AdminSidebar';
import { meQuery } from '@/features/auth/api';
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

/** 관리자 권한 검사는 ureka-admin이 생기면 서버의 403으로 처리한다. 지금은 회원이면 들어올 수 있다 */
export function AdminLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const status = useSessionStatus();
  const me = useQuery({ ...meQuery, enabled: status === 'member' });

  if (status === 'restoring') return <StateView kind="loading" />;
  if (status !== 'member') return <Navigate to="/login" replace state={returnState(pathname)} />;
  if (pathname === '/admin' || pathname === '/admin/') return <Navigate to="/admin/alerts" replace />;

  return (
    <div className={styles.layout}>
      <AdminSidebar
        page={pathname.startsWith('/admin/incidents') ? 'incidents' : 'alerts'}
        environment={import.meta.env.DEV ? '개발 환경' : undefined}
        operator={me.data?.nickname ?? '운영자'}
        onNavigate={(page) => void navigate(`/admin/${page}`)}
      />
      <main className={styles.main}>
        <Outlet />
      </main>
      <Notice />
    </div>
  );
}
