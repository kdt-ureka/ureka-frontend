import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { WatchConfirmBanner } from '@/components/organisms/WatchConfirmBanner';
import { initialPending } from '@/mocks/previewData';
import styles from './HomePage.module.css';

/**
 * Figma HOME-001 · 시청 확인 배너(2413:47884). 회원에게만 보이고, 닫을 때까지 남는다. Figma대로 평가하기·닫기만 둔다.
 * 평가 API가 없어 고정 시연 데이터를 쓴다(docs/temporary-decisions.md). 보러 가기 기록과 연결되지 않는다
 */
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
        confirmLabel="평가하기"
        denyLabel={null}
        onConfirm={() => void navigate('/evaluation')}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}
