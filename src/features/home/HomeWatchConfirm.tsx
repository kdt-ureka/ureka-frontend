import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { WatchConfirmBanner } from '@/components/organisms/WatchConfirmBanner';
import { initialPending } from '@/mocks/previewData';
import styles from './HomePage.module.css';

/** Figma HOME-001 · 시청 확인 배너. 회원에게만 보이고, 답하거나 닫을 때까지 남는다 */
export function HomeWatchConfirm() {
  const navigate = useNavigate();
  const status = useSessionStatus();
  const [open, setOpen] = useState(true);
  const target = initialPending[0];
  if (status !== 'member' || !open) return null;
  return (
    <div className={styles.watchBanner}>
      <WatchConfirmBanner
        question={`어제 ‘${target.title}’ 보셨어요?`}
        caption="보러 가기를 누른 작품이에요"
        posterSrc={target.poster}
        onConfirm={() => void navigate('/evaluation')}
        onDeny={() => setOpen(false)}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}
