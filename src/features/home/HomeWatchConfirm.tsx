import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePendingRequests, whenLabel } from '@/app/activity';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { WatchConfirmBanner } from '@/components/organisms/WatchConfirmBanner';
import styles from './HomePage.module.css';

/**
 * Figma HOME-001 · 시청 확인 배너(2413:47884). 회원에게만 보이고, 닫을 때까지 남는다. Figma대로 평가하기·닫기만 둔다.
 * 보러 가기를 누른 작품 중 아직 평가하지 않은 가장 최근 작품을 묻는다(#89)
 */
export function HomeWatchConfirm() {
  const navigate = useNavigate();
  const status = useSessionStatus();
  const [open, setOpen] = useState(true);
  const [target] = usePendingRequests();
  if (status !== 'member' || !open || !target) return null;
  return (
    <div className={styles.watchBanner}>
      <WatchConfirmBanner
        question={[whenLabel(target.at), `‘${target.title}’ 보셨어요?`].filter(Boolean).join(' ')}
        caption="보러 가기를 누른 작품이에요"
        posterSrc={target.posterUrl ?? undefined}
        confirmLabel="평가하기"
        denyLabel={null}
        onConfirm={() => void navigate('/evaluation')}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}
