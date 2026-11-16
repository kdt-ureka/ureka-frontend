import { useSessionStatus } from '@/app/sessionBootstrap';
import { Page } from '@/features/shared/Page';
import { AskHelper } from './AskHelper';
import { PopularSearches } from './PopularSearches';
import { RecentSearches } from './RecentSearches';
import { SearchField, useRunSearch } from './SearchField';
import styles from './SearchPage.module.css';

/** Figma SEARCH-001. 검색창 + 최근 검색어(회원) + 실시간 인기 검색어 + 오른쪽 도우미 */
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
      <aside className={styles.aside} aria-label="검색 도우미">
        <AskHelper />
      </aside>
    </Page>
  );
}
