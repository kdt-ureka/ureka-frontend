import { useNavigate } from 'react-router-dom';
import { dismissRequest, hideBanner, useActivity, usePendingRequests, whenLabel } from '@/app/activity';
import { notify } from '@/app/notice';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { WatchConfirmBanner } from '@/components/organisms/WatchConfirmBanner';
import styles from './HomePage.module.css';

/**
 * Figma HOME-001 · 평가 요청 배너(NOTI-002). 회원이 보러 가기를 누른 작품 중 아직 평가하지 않은 가장 최근 작품을 묻는다.
 * 보러 가기를 누른 작품이 없으면 보이지 않는다.
 * 닫기(X)는 배너만 내리고 평가 탭의 평가 대기에는 남긴다. ‘안 봤어요’는 평가 요청 자체를 지운다
 */
export function HomeWatchConfirm() {
  const navigate = useNavigate();
  const status = useSessionStatus();
  const hidden = useActivity((state) => state.bannerHidden);
  const target = usePendingRequests().find((item) => !hidden[item.contentId]);
  if (status !== 'member' || !target) return null;
  const close = () => {
    hideBanner(target.contentId);
    notify('평가 탭에서 언제든 평가할 수 있어요.');
  };
  const deny = () => {
    dismissRequest(target.contentId);
    notify(`‘${target.title}’ 평가 요청을 지웠어요.`);
  };
  return (
    <div className={styles.watchBanner}>
      <WatchConfirmBanner
        question={`${whenLabel(target.at)} ‘${target.title}’ 보셨어요?`}
        caption="보러 가기를 누른 작품이에요"
        posterSrc={target.posterUrl ?? undefined}
        confirmLabel="평가하기"
        onConfirm={() => void navigate('/evaluation')}
        onDeny={deny}
        onClose={close}
      />
    </div>
  );
}
