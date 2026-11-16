import { useQuery } from '@tanstack/react-query';
import type { PopularSearch } from '@/app/api/contract';
import { Divider } from '@/components/atoms/Divider';
import { popularSearchesQuery } from './api';
import styles from './SearchPage.module.css';

const pad = (value: number) => String(value).padStart(2, '0');

/** Figma ‘10.27 18:30 기준’ 꼴. 날짜를 읽지 못하면 표시하지 않는다 */
function updatedLabel(updatedAt: string) {
  const at = new Date(updatedAt);
  if (Number.isNaN(at.getTime())) return null;
  return `${pad(at.getMonth() + 1)}.${pad(at.getDate())} ${pad(at.getHours())}:${pad(at.getMinutes())} 기준`;
}

function Column({ items, onSearch }: { items: PopularSearch[]; onSearch: (query: string) => void }) {
  return (
    <ol className={styles.popularColumn}>
      {items.map((item) => (
        <li key={item.rank}>
          <button type="button" className={styles.popularItem} onClick={() => onSearch(item.query)}>
            <span className={item.rank <= 3 ? `${styles.rank} ${styles.rankTop}` : styles.rank}>{item.rank}</span>
            <span className={styles.popularQuery}>{item.query}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

/** Figma ‘Card · 인기 검색어’. 부가 기능이라 비어 있거나 실패하면 구역만 숨긴다 */
export function PopularSearches({ onSearch }: { onSearch: (query: string) => void }) {
  const popular = useQuery(popularSearchesQuery);
  if (!popular.data?.items.length) return null;
  const { items, updatedAt } = popular.data;
  const half = Math.ceil(items.length / 2);
  const updated = updatedLabel(updatedAt);
  return (
    <section className={styles.popular} aria-labelledby="popular-title">
      <div className={styles.popularHeader}>
        <h2 id="popular-title" className={styles.popularTitle}>
          실시간 인기 검색어
        </h2>
        {updated && <span className={styles.popularUpdated}>{updated}</span>}
      </div>
      <div className={styles.popularColumns}>
        <Column items={items.slice(0, half)} onSearch={onSearch} />
        <Divider orientation="vertical" tone="subtle" className={styles.popularDivider} />
        <Column items={items.slice(half)} onSearch={onSearch} />
      </div>
    </section>
  );
}
