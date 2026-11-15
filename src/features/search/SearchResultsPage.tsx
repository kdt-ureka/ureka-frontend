import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { SearchHit } from '@/app/api/contract';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { Button } from '@/components/atoms/Button';
import { Poster } from '@/components/atoms/Poster';
import { EmptyState } from '@/components/molecules/EmptyState';
import { StateView } from '@/components/molecules/StateView';
import { TabList } from '@/components/organisms/TabList';
import { LoadError } from '@/features/shared/LoadError';
import { Page } from '@/features/shared/Page';
import { errorMessage } from '@/features/shared/errors';
import { searchQuerySchema } from '@/features/validation';
import { searchQuery, type SearchType } from './api';
import { AskHelper } from './AskHelper';
import { RecentSearches } from './RecentSearches';
import { SearchField, useRunSearch } from './SearchField';
import styles from './SearchPage.module.css';

const ROLE_LABELS = { ACTOR: '배우', DIRECTOR: '감독' };

function Hit({ hit }: { hit: SearchHit }) {
  if (hit.type === 'CONTENT') {
    return (
      <Link className={styles.hit} to={`/contents/${encodeURIComponent(hit.id)}`}>
        <Poster className={styles.poster} alt="" />
        <span className={styles.hitText}>
          <span className={styles.hitTitle}>{hit.title}</span>
        </span>
      </Link>
    );
  }
  return (
    <Link className={styles.hit} to={`/people/${encodeURIComponent(hit.id)}?${new URLSearchParams({ name: hit.name })}`}>
      <span className={styles.hitText}>
        <span className={styles.hitTitle}>{hit.name}</span>
        <span className={styles.hitMeta}>{ROLE_LABELS[hit.type]}</span>
      </span>
    </Link>
  );
}

/** API가 받는 유형 그대로 탭을 둔다. Figma 탭(인기·영화·시리즈·인물)은 API에 대응 값이 없다 */
const TABS: Array<{ key: SearchType; label: string }> = [
  { key: 'all', label: '전체' },
  { key: 'content', label: '작품' },
  { key: 'actor', label: '배우' },
  { key: 'director', label: '감독' },
];

const emptyMessage = (query: string) => `'${query}'의 검색 결과가 없어요`;

function Results({ query, type }: { query: string; type: SearchType }) {
  const results = useInfiniteQuery(searchQuery(query, type));
  if (results.isPending) return <StateView kind="loading" />;
  if (!results.data) return <LoadError error={results.error} onRetry={() => void results.refetch()} />;
  const hits = results.data.pages.flatMap((page) => page.items);
  if (hits.length === 0) return <EmptyState className={styles.empty} message={emptyMessage(query)} />;
  return (
    <>
      <ul className={styles.results}>
        {hits.map((hit) => (
          <li key={`${hit.type}-${hit.id}`}>
            <Hit hit={hit} />
          </li>
        ))}
      </ul>
      {results.isFetchNextPageError && <StateView kind="error" title={errorMessage(results.error)} />}
      {results.hasNextPage && (
        <Button
          variant="tertiary"
          className={styles.more}
          disabled={results.isFetchingNextPage}
          onClick={() => void results.fetchNextPage()}
        >
          더 보기
        </Button>
      )}
    </>
  );
}

/** Figma SEARCH-002. 검색창 + 최근 검색어(회원) + 유형 탭 + 결과 그리드 / 검색 실패 빈 상태 */
export function SearchResultsPage() {
  const [params] = useSearchParams();
  const status = useSessionStatus();
  const search = useRunSearch();
  const [type, setType] = useState<SearchType>('all');
  const parsed = searchQuerySchema.safeParse(params.get('q') ?? '');
  const query = parsed.success ? parsed.data : undefined;

  return (
    <Page title="검색 결과" description={query} className={styles.searchPage}>
      <div className={`${styles.column} ${styles.resultsColumn}`}>
        <div className={styles.top}>
          <SearchField key={query ?? ''} initialValue={query} onSearch={search} />
          {status === 'member' && <RecentSearches onSearch={search} />}
        </div>
        {parsed.success ? (
          <div className={styles.resultsBody}>
            <div className={styles.tabs}>
              <TabList label="검색 결과 유형" tabs={TABS} value={type} onChange={(key) => setType(key as SearchType)} />
            </div>
            <Results key={`${parsed.data}-${type}`} query={parsed.data} type={type} />
          </div>
        ) : (
          <EmptyState className={styles.empty} message={parsed.error.issues[0].message} />
        )}
      </div>
      <aside className={styles.aside} aria-label="검색 도우미">
        <AskHelper />
      </aside>
    </Page>
  );
}
