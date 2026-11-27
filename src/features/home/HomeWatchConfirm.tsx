import { useNavigate } from 'react-router-dom';
import { dismissRequest, usePendingRequests, whenLabel } from '@/app/activity';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { WatchConfirmBanner } from '@/components/organisms/WatchConfirmBanner';
import styles from './HomePage.module.css';

/**
 * Figma HOME-001 · 평가 요청 배너(NOTI-002). 회원이 보러 가기를 누른 작품 중 아직 평가하지 않은 가장 최근 작품을 묻는다.
 * 보러 가기를 누른 작품이 없으면 보이지 않는다. 닫거나 안 봤다고 하면 그 작품은 다시 묻지 않는다
 */
export function HomeWatchConfirm() {
  const navigate = useNavigate();
  const status = useSessionStatus();
  const [target] = usePendingRequests();
  if (status !== 'member' || !target) return null;
  const dismiss = () => dismissRequest(target.contentId);
  return (
    <div className={styles.watchBanner}>
      <WatchConfirmBanner
        question={`${whenLabel(target.at)} ‘${target.title}’ 보셨어요?`}
        caption="보러 가기를 누른 작품이에요"
        posterSrc={target.posterUrl ?? undefined}
        confirmLabel="평가하기"
        onConfirm={() => void navigate('/evaluation')}
        onDeny={dismiss}
        onClose={dismiss}
      />
    </div>
  );
}
