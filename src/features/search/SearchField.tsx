import { useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { SearchBar } from '@/components/molecules/SearchBar';
import { searchQuerySchema } from '@/features/validation';
import { recentSearchesQuery, saveRecentSearch } from './api';
import styles from './SearchPage.module.css';

/** 검색 실행: 회원이면 최근 검색어에 저장하고 결과 화면으로 간다 */
export function useRunSearch() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const status = useSessionStatus();
  return (query: string) => {
    if (status === 'member') {
      // 저장 실패가 검색을 막으면 안 된다
      void saveRecentSearch(query)
        .then(() => queryClient.invalidateQueries({ queryKey: recentSearchesQuery.queryKey }))
        .catch(() => {});
    }
    void navigate(`/search/results?${new URLSearchParams({ q: query })}`);
  };
}

/** Figma Search Bar + 검색어 검사. 잘못된 검색어는 실행하지 않고 아래에 안내한다 */
export function SearchField({ initialValue = '', onSearch }: { initialValue?: string; onSearch: (query: string) => void }) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string>();
  const errorId = useId();

  const submit = (raw: string) => {
    const parsed = searchQuerySchema.safeParse(raw);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setError(undefined);
    onSearch(parsed.data);
  };

  return (
    <div className={styles.field}>
      {/* PD 리뷰(#114, Figma 2834:40002): 검색 바 통일. Search 라벨 없이 55 높이 · 모서리 16 · border/default */}
      <SearchBar
        label=""
        className={styles.bar}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onSearch={submit}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
