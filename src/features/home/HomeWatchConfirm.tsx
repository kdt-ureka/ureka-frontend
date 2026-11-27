import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  dismissRequest,
  hideBanner,
  restoreRequest,
  showBanner,
  useActivity,
  usePendingRequests,
  whenLabel,
  type WatchRecord,
} from '@/app/activity';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { Snackbar } from '@/components/molecules/Snackbar';
import { WatchConfirmBanner } from '@/components/organisms/WatchConfirmBanner';
import styles from './HomePage.module.css';

/** Figma Snackbar 기준 표시 시간 */
const UNDO_MS = 6000;

type Undo = { item: WatchRecord; kind: 'closed' | 'denied' };

/**
 * Figma HOME-001 · 평가 요청 배너(NOTI-002). 회원이 보러 가기를 누른 작품 중 아직 평가하지 않은 가장 최근 작품을 묻는다.
 * 보러 가기를 누른 작품이 없으면 보이지 않는다.
 * 닫기(X)는 배너만 내리고 평가 탭의 평가 대기에는 남긴다. ‘안 봤어요’는 평가 요청 자체를 지운다. 둘 다 되돌리기로 살린다
 */
export function HomeWatchConfirm() {
  const navigate = useNavigate();
  const status = useSessionStatus();
  const hidden = useActivity((state) => state.bannerHidden);
  const target = usePendingRequests().find((item) => !hidden[item.contentId]);
  const [undo, setUndo] = useState<Undo | null>(null);

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [undo]);

  if (status !== 'member') return null;

  const close = (item: WatchRecord) => {
    hideBanner(item.contentId);
    setUndo({ item, kind: 'closed' });
  };
  const deny = (item: WatchRecord) => {
    dismissRequest(item.contentId);
    setUndo({ item, kind: 'denied' });
  };
  const revert = () => {
    if (!undo) return;
    if (undo.kind === 'closed') showBanner(undo.item.contentId);
    else restoreRequest(undo.item.contentId);
    setUndo(null);
  };

  return (
    <>
      {target && (
        <div className={styles.watchBanner}>
          <WatchConfirmBanner
            question={`${whenLabel(target.at)} ‘${target.title}’ 보셨어요?`}
            caption="보러 가기를 누른 작품이에요"
            posterSrc={target.posterUrl ?? undefined}
            confirmLabel="평가하기"
            onConfirm={() => void navigate('/evaluation')}
            onDeny={() => deny(target)}
            onClose={() => close(target)}
          />
        </div>
      )}
      {undo && (
        <div className={styles.undoSnackbar}>
          <Snackbar
            message={
              undo.kind === 'closed'
                ? `‘${undo.item.title}’ 알림을 닫았어요. 평가 탭에서 평가할 수 있어요`
                : `‘${undo.item.title}’ 평가 요청을 지웠어요`
            }
            actionLabel="되돌리기"
            onAction={revert}
          />
        </div>
      )}
    </>
  );
}
