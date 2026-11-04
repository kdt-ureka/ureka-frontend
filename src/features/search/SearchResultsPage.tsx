import { useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { SearchHit } from '@/app/api/contract';
import { Button } from '@/components/atoms/Button';
import { Poster } from '@/components/atoms/Poster';
import { Character } from '@/components/molecules/Character';
import { StateView } from '@/components/molecules/StateView';
import { LoadError } from '@/features/shared/LoadError';
import { Page } from '@/features/shared/Page';
import { errorMessage } from '@/features/shared/errors';
import { searchQuerySchema } from '@/features/validation';
import { searchQuery, type SearchType } from './api';
import styles from './SearchPage.module.css';

const ROLE_LABELS = { ACTOR: '배우', DIRECTOR: '감독' };

function Hit({ hit }: { hit: SearchHit }) {
  if (hit.type === 'CONTENT') {
    return (
      <Link className={styles.hit} to={`/contents/${encodeURIComponent(hit.id)}`}>
        <Poster className={styles.poster} alt="" />
        <span className={styles.hitText}>
          <span>{hit.title}</span>
        </span>
      </Link>
    );
  }
  return (
    <Link className={styles.hit} to={`/people/${encodeURIComponent(hit.id)}?${new URLSearchParams({ name: hit.name })}`}>
      <span className={styles.hitText}>
        <span>{hit.name}</span>
        <span className={styles.hitMeta}>{ROLE_LABELS[hit.type]}</span>
      </span>
    </Link>
  );
}

const TYPES: Array<[SearchType, string]> = [
  ['all', '전체'],
  ['content', '작품'],
  ['actor', '배우'],
  ['director', '감독'],
];

function Results({ query, type }: { query: string; type: SearchType }) {
  const results = useInfiniteQuery(searchQuery(query, type));
  if (results.isPending) return <StateView kind="loading" />;
  if (!results.data) return <LoadError error={results.error} onRetry={() => void results.refetch()} />;
  const hits = results.data.pages.flatMap((page) => page.items);
  if (hits.length === 0) return <StateView kind="empty" title="검색 결과가 없어요." />;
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
        <Button variant="secondary" disabled={results.isFetchingNextPage} onClick={() => void results.fetchNextPage()}>
          더 보기
        </Button>
      )}
    </>
  );
}

export function SearchResultsPage() {
  const [params] = useSearchParams();
  const [type, setType] = useState<SearchType>('all');
  const parsed = searchQuerySchema.safeParse(params.get('q') ?? '');
  return (
    <Page title="검색 결과" description={parsed.success ? parsed.data : undefined} className={styles.searchPage}>
      {parsed.success ? (
        <>
          <div className={styles.resultTabs} role="tablist" aria-label="검색 결과 유형">
            {TYPES.map(([value, label]) => (
              <button
                type="button"
                role="tab"
                key={value}
                aria-selected={type === value}
                className={type === value ? styles.resultTabActive : ''}
                onClick={() => setType(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <Results key={`${parsed.data}-${type}`} query={parsed.data} type={type} />
          <section className={styles.helper}>
            <Character message="제목이 기억나지 않나요?" />
          </section>
        </>
      ) : (
        <StateView kind="empty" title={parsed.error.issues[0].message} />
      )}
    </Page>
  );
}
