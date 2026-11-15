import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { notify } from '@/app/notice';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { IconButton } from '@/components/atoms/IconButton';
import { Character } from '@/components/molecules/Character';
import { StateView } from '@/components/molecules/StateView';
import { TextField } from '@/components/molecules/TextField';
import { RECOMMEND_ENTRY_PATH } from '@/features/persona/entry';
import { LoadError } from '@/features/shared/LoadError';
import { Page } from '@/features/shared/Page';
import forms from '@/features/shared/forms.module.css';
import { searchQuerySchema } from '@/features/validation';
import { clearRecentSearches, deleteRecentSearch, recentSearchesQuery, saveRecentSearch } from './api';
import { PopularSearches } from './PopularSearches';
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

function RecentSearches({ onSearch }: { onSearch: (query: string) => void }) {
  const recents = useQuery(recentSearchesQuery);
  const remove = useRecentMutation(deleteRecentSearch);
  const clear = useRecentMutation<void>(clearRecentSearches);

  return (
    <section className={forms.section}>
      <div className={styles.recentHeader}>
        <h2 className={forms.sectionTitle}>최근 검색어</h2>
        {Boolean(recents.data?.length) && (
          <Button variant="ghost" size="s" disabled={clear.isPending} onClick={() => clear.mutate()}>
            전체 삭제
          </Button>
        )}
      </div>
      {recents.isPending && <StateView kind="loading" />}
      {recents.isError && <LoadError error={recents.error} onRetry={() => void recents.refetch()} />}
      {recents.data?.length === 0 && <p className={forms.hint}>최근 검색어가 없어요.</p>}
      <div className={styles.recentList}>
        {recents.data?.map((item) => (
          <div key={item.recentSearchId} className={styles.recentItem}>
            <Button variant="ghost" size="s" className={styles.recentQuery} onClick={() => onSearch(item.query)}>
              {item.query}
            </Button>
            <IconButton icon="close" size="s" label={`${item.query} 삭제`} onClick={() => remove.mutate(item.recentSearchId)} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function SearchPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const status = useSessionStatus();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string>();

  const search = (query: string) => {
    if (status === 'member') {
      // 저장 실패가 검색을 막으면 안 된다
      void saveRecentSearch(query)
        .then(() => queryClient.invalidateQueries({ queryKey: recentSearchesQuery.queryKey }))
        .catch(() => {});
    }
    void navigate(`/search/results?${new URLSearchParams({ q: query })}`);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = searchQuerySchema.safeParse(value);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setError(undefined);
    search(parsed.data);
  };

  return (
    <Page title="검색" className={`${styles.searchPage} ${styles.searchLanding}`}>
      <form onSubmit={submit} noValidate role="search">
        <TextField
          label="Search"
          type="search"
          aria-label="검색어"
          placeholder="제목, 감독, 배우를 검색해 보세요"
          value={value}
          error={error}
          onChange={(event) => setValue(event.target.value)}
        />
      </form>
      {status === 'member' && <RecentSearches onSearch={search} />}
      <PopularSearches onSearch={search} />
      <section className={styles.helper}>
        <Character message="상황이나 분위기만 말해도 찾아주는 AI 페르소나에게 물어보세요!" />
        <Button variant="primary" onClick={() => navigate(RECOMMEND_ENTRY_PATH)}>
          물어보러 가기 <Icon name="chevron-right" size="s" />
        </Button>
      </section>
    </Page>
  );
}
