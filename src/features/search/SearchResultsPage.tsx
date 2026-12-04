import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { SearchHit } from '@/app/api/contract';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { Button } from '@/components/atoms/Button';
import { IconButton } from '@/components/atoms/IconButton';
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
import { AskHelper } from './AskHelper';
import { RecentSearches } from './RecentSearches';
import { SearchField, useRunSearch } from './SearchField';
import styles from './SearchPage.module.css';

const ROLE_LABELS = { ACTOR: '배우', DIRECTOR: '감독' };

interface FavoriteControls {
  favoriteIds: ReadonlySet<string>;
  onToggleFavorite: (id: string) => void;
}

/**
 * Figma SEARCH-002 작품 카드: 포스터 + 제목 + ‘공개 연도 · 장르’.
 * 검색 API는 id·제목만 주므로 작품 상세(API-CONTENT-002)로 포스터·연도·장르를 채운다. 못 받으면 제목만 그린다
 */
function ContentHit({
  id,
  title,
  isFavorite,
  onToggleFavorite,
}: {
  id: string;
  title: string;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
}) {
  const detail = useQuery({ ...contentQuery(id), retry: false, staleTime: 5 * 60 * 1000 });
  const catalogs = useQuery(catalogsQuery);
  const content = detail.data;
  const genres = content?.genreNames?.length
    ? content.genreNames
    : (content?.genreIds.flatMap((genreId) => catalogs.data?.genres.find((genre) => genre.id === genreId)?.label ?? []) ?? []);
  const meta = [content?.releaseYear, genres.slice(0, 2).join(', ')].filter(Boolean).join(' · ');
  const href = `/contents/${encodeURIComponent(id)}`;
  return (
    <div className={styles.hit}>
      <Link className={styles.posterLink} to={href} tabIndex={-1} aria-hidden="true">
        <Poster className={styles.resultPoster} src={content?.posterUrl ?? undefined} alt="" />
      </Link>
      <div className={`${styles.hitText} ${styles.contentText}`}>
        <div className={styles.hitTitleRow}>
          <Link className={styles.contentTitle} to={href}>
            {title}
          </Link>
          <IconButton
            className={styles.favoriteButton}
            icon="heart"
            size="s"
            label={`${title} 찜하기`}
            aria-pressed={isFavorite}
            onClick={() => onToggleFavorite(id)}
          />
        </div>
        {meta && <span className={styles.contentMeta}>{meta}</span>}
      </div>
    </div>
  );
}

function Hit({ hit, favoriteIds, onToggleFavorite }: { hit: SearchHit } & FavoriteControls) {
  if (hit.type === 'CONTENT') {
    return <ContentHit id={hit.id} title={hit.title} isFavorite={favoriteIds.has(hit.id)} onToggleFavorite={onToggleFavorite} />;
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

function Results({ query, type, favoriteIds, onToggleFavorite }: { query: string; type: SearchType } & FavoriteControls) {
  const results = useInfiniteQuery(searchQuery(query, type));
  if (results.isPending) return <StateView kind="loading" />;
  if (!results.data) return <LoadError error={results.error} onRetry={() => void results.refetch()} />;
  const hits = results.data.pages.flatMap((page) => page.items);
  if (hits.length === 0) return <EmptyState className={styles.empty} message={emptyMessage(query)} />;
  return (
    <>
      <ul className={`${styles.results} ${styles.searchResults}`}>
        {hits.map((hit) => (
          <li key={`${hit.type}-${hit.id}`}>
            <Hit hit={hit} favoriteIds={favoriteIds} onToggleFavorite={onToggleFavorite} />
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
  const [favoriteIds, setFavoriteIds] = useState<ReadonlySet<string>>(() => new Set());
  function toggleFavorite(id: string) {
    setFavoriteIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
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
            <Results
              key={`${parsed.data}-${type}`}
              query={parsed.data}
              type={type}
              favoriteIds={favoriteIds}
              onToggleFavorite={toggleFavorite}
            />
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
