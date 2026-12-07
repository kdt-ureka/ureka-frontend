import { useNavigate } from 'react-router-dom';
import { logout } from '@/app/api/session';
import { notify } from '@/app/notice';

/** 회원 화면에서 토큰을 먼저 지우면 가드가 로그인으로 보내므로 홈으로 옮긴 뒤 해제한다 */
export function useLogout() {
  const navigate = useNavigate();
  return async () => {
    await navigate('/', { replace: true });
    const { remoteRevoked } = await logout();
    notify(
      remoteRevoked ? '로그아웃했어요.' : '이 브라우저에서는 로그아웃했지만 서버 확인에 실패했어요.',
      remoteRevoked ? 'success' : 'error',
    );
  };
}
