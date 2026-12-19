import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { StateView } from '@/components/molecules/StateView';
import { returnLocationStateOf, returnPathOf, returnState } from './returnPath';
import { startSessionRestore, useSessionStatus } from './sessionBootstrap';

export function RestoreFailed() {
  return (
    <StateView
      kind="error"
      title="로그인 상태를 확인하지 못했어요"
      description="잠시 후 다시 시도해 주세요."
      actionLabel="다시 시도"
      onAction={() => void startSessionRestore({ force: true })}
    />
  );
}

/** 회원 여부가 정해진 뒤에만 비회원 토큰을 쓰는 화면을 연다. 복원 전에 발급하면 회원이 비회원으로 요청하게 된다 */
export function SessionBoundary() {
  const status = useSessionStatus();
  if (status === 'restoring') return <StateView kind="loading" />;
  if (status === 'unknown') return <RestoreFailed />;
  return <Outlet />;
}

export function RequireMember() {
  const status = useSessionStatus();
  const { pathname, search, state } = useLocation();
  if (status === 'restoring') return <StateView kind="loading" />;
  if (status === 'unknown') return <RestoreFailed />;
  if (status === 'guest') return <Navigate to="/login" replace state={returnState(`${pathname}${search}`, state)} />;
  return <Outlet />;
}

export function GuestOnly() {
  const status = useSessionStatus();
  const { state } = useLocation();
  if (status === 'restoring') return <StateView kind="loading" />;
  if (status === 'member') return <Navigate to={returnPathOf(state)} replace state={returnLocationStateOf(state)} />;
  return <Outlet />;
}
