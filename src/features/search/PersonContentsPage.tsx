import { useInfiniteQuery } from '@tanstack/react-query';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/atoms/Button';
import { Poster } from '@/components/atoms/Poster';
import { EmptyState } from '@/components/molecules/EmptyState';
import { StateView } from '@/components/molecules/StateView';
import { LoadError } from '@/features/shared/LoadError';
import { Page } from '@/features/shared/Page';
import { errorMessage } from '@/features/shared/errors';
import { personContentsQuery } from './api';
import styles from './SearchPage.module.css';

export function PersonContentsPage() {
  const { personId = '' } = useParams();
  const [params] = useSearchParams();
  const contents = useInfiniteQuery(personContentsQuery(personId));
  const items = contents.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <Page title={params.get('name') ?? '인물의 작품'} description="이 인물이 참여한 작품이에요." className={styles.personPage}>
      {contents.isPending && <StateView kind="loading" />}
      {!contents.isPending && !contents.data && <LoadError error={contents.error} onRetry={() => void contents.refetch()} />}
      {contents.data && items.length === 0 && <EmptyState className={styles.empty} message="작품이 없어요." />}
      <ul className={styles.results}>
        {items.map(({ contentId, title, releaseYear, posterUrl }) => (
          <li key={contentId}>
            <Link className={styles.hit} to={`/contents/${encodeURIComponent(contentId)}`}>
              <Poster className={styles.poster} src={posterUrl ?? undefined} alt="" />
              <span className={styles.hitText}>
                <span className={styles.hitTitle}>{title}</span>
                {releaseYear !== null && <span className={styles.hitMeta}>{releaseYear}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {contents.isFetchNextPageError && <StateView kind="error" title={errorMessage(contents.error)} />}
      {contents.hasNextPage && (
        <Button
          variant="tertiary"
          className={styles.more}
          disabled={contents.isFetchingNextPage}
          onClick={() => void contents.fetchNextPage()}
        >
          더 보기
        </Button>
      )}
    </Page>
  );
}
