import { useQuery } from '@tanstack/react-query';
import { popularSearchesQuery } from './api';
import styles from './SearchPage.module.css';

/** 부가 기능이라 비어 있거나 실패하면 구역만 숨긴다 */
export function PopularSearches({ onSearch }: { onSearch: (query: string) => void }) {
  const popular = useQuery(popularSearchesQuery);
  if (!popular.data?.items.length) return null;
  return (
    <section className={styles.trending} aria-labelledby="popular-title">
      <h2 id="popular-title">인기 검색어</h2>
      <div className={styles.trendingGrid}>
        {popular.data.items.map((item) => (
          <button type="button" className={styles.trendingItem} key={item.rank} onClick={() => onSearch(item.query)}>
            <strong>{item.rank}</strong>
            <span>{item.query}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
