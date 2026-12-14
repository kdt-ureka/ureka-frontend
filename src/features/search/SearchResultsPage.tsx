import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { SearchHit } from '@/app/api/contract';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { Poster } from '@/components/atoms/Poster';
import { EmptyState } from '@/components/molecules/EmptyState';
import { StateView } from '@/components/molecules/StateView';
import { TabList } from '@/components/organisms/TabList';
import { contentQuery } from '@/features/content/api';
import { catalogsQuery } from '@/features/persona/api';
import { LoadError } from '@/features/shared/LoadError';
import { Page } from '@/features/shared/Page';
import { errorMessage } from '@/features/shared/errors';
import { searchQuerySchema } from '@/features/validation';
import { searchQuery, type SearchType } from './api';
import { RecentSearches } from './RecentSearches';
import { SearchField, useRunSearch } from './SearchField';
import styles from './SearchPage.module.css';

/**
 * Figma SEARCH-002 작품 카드: 포스터 + 제목 + ‘유형 · 공개 연도’.
 * 검색 API는 id·제목만 주므로 작품 상세(API-CONTENT-002)로 포스터·유형·연도를 채운다. 못 받으면 제목만 그린다
 */
function ContentHit({ id, title }: { id: string; title: string }) {
  const [saved, setSaved] = useState(false);
  const detail = useQuery({ ...contentQuery(id), retry: false, staleTime: 5 * 60 * 1000 });
  const catalogs = useQuery(catalogsQuery);
  const content = detail.data;
  // Figma SEARCH-002(2834:40132): ‘영화 · 2016’처럼 유형과 공개 연도
  const type = catalogs.data?.contentTypes.find((entry) => entry.contentTypeId === content?.contentTypeId)?.name;
  const meta = [type, content?.releaseYear].filter(Boolean).join(' · ');
  const path = `/contents/${encodeURIComponent(id)}`;
  return (
    <div className={styles.hit}>
      <Link to={path} tabIndex={-1} aria-hidden="true">
        <Poster className={styles.poster} src={content?.posterUrl ?? undefined} alt="" />
      </Link>
      <span className={styles.hitText}>
        <span className={styles.hitTitleRow}>
          <Link className={styles.hitTitle} to={path}>
            {title}
          </Link>
          {/* Figma SEARCH-002(2834:40132) 제목 옆 찜. 찜 API가 없어 작품 상세의 찜처럼 화면에서만 바뀐다 */}
          <button
            type="button"
            className={styles.hitSave}
            aria-label={`${title} 찜`}
            aria-pressed={saved}
            onClick={() => setSaved((value) => !value)}
          >
            <Icon name="heart" size="m" />
          </button>
        </span>
        {meta && <span className={styles.hitMeta}>{meta}</span>}
      </span>
    </div>
  );
}

type PersonHit = Extract<SearchHit, { type: 'ACTOR' | 'DIRECTOR' }>;

/**
 * PD 리뷰(#114, 12/11) · Figma SEARCH-002 배우검색(5836:20727) Cast Item: 사진 64 + 이름 Label/Large.
 * 검색 API는 인물 사진을 주지 않아 시안처럼 빈 사진 칸을 둔다. 누르면 지금 있는 데이터 중 가장 가까운 ‘인물의 작품’ 화면으로 간다
 */
function PersonItem({ hit }: { hit: PersonHit }) {
  return (
    <Link className={styles.cast} to={`/people/${encodeURIComponent(hit.id)}?${new URLSearchParams({ name: hit.name })}`}>
      <span className={styles.castPhoto} aria-hidden="true" />
      <span className={styles.castName}>{hit.name}</span>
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
  const contents = hits.filter((hit) => hit.type === 'CONTENT');
  const people = hits.filter((hit): hit is PersonHit => hit.type !== 'CONTENT');
  return (
    <>
      {contents.length > 0 && (
        <ul className={styles.results}>
          {contents.map((hit) => (
            <li key={`${hit.type}-${hit.id}`}>
              <ContentHit id={hit.id} title={hit.title} />
            </li>
          ))}
        </ul>
      )}
      {people.length > 0 && (
        <ul className={styles.castList} aria-label="인물">
          {people.map((hit) => (
            <li key={`${hit.type}-${hit.id}`}>
              <PersonItem hit={hit} />
            </li>
          ))}
        </ul>
      )}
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

function SearchResultsBody({ query }: { query: string }) {
  const [type, setType] = useState<SearchType>('all');
  return (
    <div className={styles.resultsBody}>
      <div className={styles.tabs}>
        <TabList label="검색 결과 유형" tabs={TABS} value={type} onChange={(key) => setType(key as SearchType)} />
      </div>
      <Results key={type} query={query} type={type} />
    </div>
  );
}

/** Figma SEARCH-002. 검색창 + 최근 검색어(회원) + 유형 탭 + 결과 그리드 / 검색 실패 빈 상태 */
export function SearchResultsPage() {
  const [params] = useSearchParams();
  const status = useSessionStatus();
  const search = useRunSearch();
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
          <SearchResultsBody key={parsed.data} query={parsed.data} />
        ) : (
          <EmptyState className={styles.empty} message={parsed.error.issues[0].message} />
        )}
      </div>
    </Page>
  );
}
