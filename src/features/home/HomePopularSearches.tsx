import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { PopularSearch, RankChange } from '@/app/api/contract';
import { popularSearchesQuery } from '@/features/search/api';
import styles from './HomePage.module.css';

/** PD 요청(#100): 검색어가 아래에서 위로 바뀐 뒤 800ms 머물렀다가 다음 순위로 넘어간다 */
const ROTATION_DELAY_MS = 800;
/** HomePage.module.css의 searchTermIn·searchTermOut 길이 */
const TRANSITION_MS = 240;
const rankMarks: Record<RankChange, string> = { NEW: 'NEW', UP: '▲', DOWN: '▼', SAME: '-' };

function SearchTerm({ item }: { item: PopularSearch }) {
  return (
    <>
      <span className={styles.popularRank}>{item.rank}</span>
      <span className={styles.popularQuery}>{item.query}</span>
      <span className={styles.popularChange}>{rankMarks[item.change ?? 'SAME']}</span>
    </>
  );
}

export function HomePopularSearches() {
  const { data } = useQuery(popularSearchesQuery);
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = data?.items.length ?? 0;
  const item = count > 0 ? data?.items[step % count] : undefined;
  const previous = step > 0 && count > 1 ? data?.items[(step - 1) % count] : undefined;

  useEffect(() => {
    if (count < 2 || paused) return;
    const timer = window.setInterval(() => setStep((current) => current + 1), TRANSITION_MS + ROTATION_DELAY_MS);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  if (!item) return null;

  return (
    <div className={styles.popular} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <span className={styles.popularLabel}>실시간 인기 검색어</span>
      <div className={styles.popularViewport}>
        {previous && (
          <div key={`leaving-${step}`} aria-hidden="true" className={`${styles.popularItem} ${styles.popularItemLeaving}`}>
            <SearchTerm item={previous} />
          </div>
        )}
        <div key={step} className={previous ? `${styles.popularItem} ${styles.popularItemEntering}` : styles.popularItem}>
          <SearchTerm item={item} />
        </div>
      </div>
    </div>
  );
}
