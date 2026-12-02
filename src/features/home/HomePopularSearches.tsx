import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { RankChange } from '@/app/api/contract';
import { popularSearchesQuery } from '@/features/search/api';
import styles from './HomePage.module.css';

const ROTATION_DELAY_MS = 800;
const rankMarks: Record<RankChange, string> = { NEW: 'NEW', UP: '▲', DOWN: '▼', SAME: '-' };

export function HomePopularSearches() {
  const { data } = useQuery(popularSearchesQuery);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = data?.items.length ?? 0;
  const item = data?.items[index % count];

  useEffect(() => {
    if (count < 2 || paused) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % count), ROTATION_DELAY_MS);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  if (!item) return null;

  return (
    <div className={styles.popular} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <span className={styles.popularLabel}>실시간 인기 검색어</span>
      <div className={styles.popularViewport}>
        <div className={styles.popularItem} key={item.rank}>
          <span className={styles.popularRank}>{item.rank}</span>
          <span className={styles.popularQuery}>{item.query}</span>
          <span className={styles.popularChange}>{rankMarks[item.change ?? 'SAME']}</span>
        </div>
      </div>
    </div>
  );
}
