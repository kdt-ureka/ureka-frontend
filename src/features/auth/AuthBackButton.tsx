import { useLocation, useNavigate } from 'react-router-dom';
import { IconButton } from '@/components/atoms/IconButton';

export function AuthBackButton({ fallback }: { fallback: '/' | '/login' }) {
  const location = useLocation();
  const navigate = useNavigate();

  const goBack = () => {
    // 브라우저 전체 기록 대신 React Router가 같은 탭에서 쌓은 앱 기록만 사용한다.
    if (location.key !== 'default' && window.history.state?.idx > 0) {
      void navigate(-1);
      return;
    }
    void navigate(fallback, { replace: true, state: fallback === '/login' ? location.state : undefined });
  };

  return <IconButton icon="arrow-left" label="뒤로가기" onClick={goBack} />;
}
