import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notify } from '@/app/notice';
import { Button } from '@/components/atoms/Button';
import { Chip } from '@/components/atoms/Chip';
import { IconButton } from '@/components/atoms/IconButton';
import { StateView } from '@/components/molecules/StateView';
import { LoadError } from '@/features/shared/LoadError';
import { clearRecentSearches, deleteRecentSearch, recentSearchesQuery } from './api';
import styles from './SearchPage.module.css';

const DELETE_FAILED = '삭제하지 못했어요. 다시 시도해 주세요.';

function useRecentMutation<T>(mutationFn: (value: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recentSearchesQuery.queryKey }),
    onError: () => notify(DELETE_FAILED),
  });
}

/** Figma SEARCH-001·002의 ‘최근 검색어’ 줄. 칩을 누르면 재검색, 칩 끝의 X로 하나씩 지운다 (회원 전용) */
export function RecentSearches({ onSearch }: { onSearch: (query: string) => void }) {
  const recents = useQuery(recentSearchesQuery);
  const remove = useRecentMutation(deleteRecentSearch);
  const clear = useRecentMutation<void>(clearRecentSearches);

  return (
    <section className={styles.recent} aria-labelledby="recent-title">
      <h2 id="recent-title" className={styles.recentTitle}>
        최근 검색어
      </h2>
      {recents.isPending && <StateView kind="loading" />}
      {recents.isError && <LoadError error={recents.error} onRetry={() => void recents.refetch()} />}
      {recents.data?.length === 0 && <p className={styles.recentEmpty}>최근 검색어가 없어요.</p>}
      {Boolean(recents.data?.length) && (
        <ul className={styles.recentList}>
          {recents.data?.map((item) => (
            <li key={item.recentSearchId} className={styles.recentItem}>
              <Chip className={styles.recentChip} onClick={() => onSearch(item.query)}>
                {item.query}
              </Chip>
              <IconButton
                icon="close"
                size="s"
                className={styles.recentDelete}
                label={`${item.query} 삭제`}
                onClick={() => remove.mutate(item.recentSearchId)}
              />
            </li>
          ))}
        </ul>
      )}
      {Boolean(recents.data?.length) && (
        <Button variant="ghost" size="s" className={styles.recentClear} disabled={clear.isPending} onClick={() => clear.mutate()}>
          전체 삭제
        </Button>
      )}
    </section>
  );
}
