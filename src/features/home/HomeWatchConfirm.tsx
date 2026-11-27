import { useNavigate } from 'react-router-dom';
import { hideBanner, useActivity, usePendingRequests, whenLabel } from '@/app/activity';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { WatchConfirmBanner } from '@/components/organisms/WatchConfirmBanner';
import styles from './HomePage.module.css';

/**
 * Figma HOME-001 · 시청 확인 배너(2413:47884). 회원이 보러 가기를 누른 작품 중 아직 평가하지 않은 가장 최근 작품을 묻는다.
 * 보러 가기를 누른 작품이 없으면 보이지 않는다. Figma대로 평가하기·닫기만 둔다.
 * 닫기는 배너만 내리고 평가 탭의 평가 대기에는 남긴다(NOTI-002 ‘나중에’). 다음으로 최근에 본 작품이 있으면 이어서 묻는다
 */
export function HomeWatchConfirm() {
  const navigate = useNavigate();
  const status = useSessionStatus();
  const hidden = useActivity((state) => state.bannerHidden);
  const target = usePendingRequests().find((item) => !hidden[item.contentId]);
  if (status !== 'member' || !target) return null;
  return (
    <div className={styles.watchBanner}>
      <WatchConfirmBanner
        question={`${whenLabel(target.at)} ‘${target.title}’ 보셨어요?`}
        caption="보러 가기를 누른 작품이에요"
        posterSrc={target.posterUrl ?? undefined}
        confirmLabel="평가하기"
        denyLabel={null}
        onConfirm={() => void navigate('/evaluation')}
        onClose={() => hideBanner(target.contentId)}
      />
    </div>
  );
}
