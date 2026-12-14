import { useSessionStatus } from '@/app/sessionBootstrap';
import { Page } from '@/features/shared/Page';
import { PopularSearches } from './PopularSearches';
import { RecentSearches } from './RecentSearches';
import { SearchField, useRunSearch } from './SearchField';
import styles from './SearchPage.module.css';

/** Figma SEARCH-001(2834:40002). 가운데 한 줄: 검색창 + 최근 검색어(회원) + 실시간 인기 검색어 */
export function SearchPage() {
  const status = useSessionStatus();
  const search = useRunSearch();

  return (
    <Page title="검색" className={styles.searchPage}>
      <div className={styles.column}>
        <div className={styles.top}>
          <SearchField onSearch={search} />
          {status === 'member' && <RecentSearches onSearch={search} />}
        </div>
        <PopularSearches onSearch={search} />
      </div>
    </Page>
  );
}
