import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getSessionGeneration } from '@/app/api/session';
import type { RatingSort, SaveRatingBody } from '@/app/api/contract';
import { Button } from '@/components/atoms/Button';
import { Poster } from '@/components/atoms/Poster';
import { Snackbar } from '@/components/molecules/Snackbar';
import { StateView } from '@/components/molecules/StateView';
import { Menu } from '@/components/organisms/Menu';
import { Pagination } from '@/components/organisms/Pagination';
import { TabList } from '@/components/organisms/TabList';
import { LoadError } from '@/features/shared/LoadError';
import { errorMessage } from '@/features/shared/errors';
import { cx } from '@/lib/cx';
import type { Completed, Pending } from '@/mocks/previewData';
import { myRatingsKey, myRatingsQuery, ratingEligibleQuery, saveRating } from './api';
import { CardIcons, CompletedEvaluationCard, RequestTitle, ReviewForm, normalizeReview, reviewError } from './CompletedEvaluationCard';
import styles from './EvaluationPage.module.css';

type Tab = 'pending' | 'completed';

/** PD 리뷰(#105): 신작순은 뺐다. 키는 회원별 작품 별점 계약의 sort 값 */
const SORTS: Partial<Record<RatingSort, string>> = {
  'created-desc': '작성순',
  'rating-desc': '내 별점 높은순',
  'rating-asc': '내 별점 낮은순',
};
const ratingDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });
const dateLabel = (iso: string) => ratingDate.format(new Date(iso)).replaceAll('-', '/');
const DAY = 24 * 60 * 60 * 1000;
/**
 * 평가 대기 제목 앞 ‘언제 본’ 문구. 최종 시안(5104:19187 등)의 ‘어제 본’ · ‘지난주 본’ · ‘2주 전 본’을 따르고,
 * 보러 간 날(서울 날짜)부터 오늘까지 지난 날 수로 고른다
 */
export function watchedLabel(iso: string, now = new Date()) {
  const days = Math.round((Date.parse(ratingDate.format(now)) - Date.parse(ratingDate.format(new Date(iso)))) / DAY);
  if (days <= 0) return '오늘 본';
  if (days === 1) return '어제 본';
  if (days < 7) return `${days}일 전 본`;
  if (days < 14) return '지난주 본';
  return `${Math.floor(days / 7)}주 전 본`;
}

/** 본문 열의 가로 가운데(px). 스낵바를 띄울 때, 사이드바를 접고 펴거나 창 크기가 바뀔 때 다시 잰다 */
function useColumnCenter(active: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [center, setCenter] = useState<number | null>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const left = rect.left + parseFloat(style.paddingLeft || '0');
      const right = rect.right - parseFloat(style.paddingRight || '0');
      setCenter((left + right) / 2);
    };
    measure();
    if (!active || typeof ResizeObserver === 'undefined') return;
    // 사이드바를 접으면 본문 칸(부모)의 폭이 바뀌고 열이 옆으로 옮겨 간다
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    if (element.parentElement) observer.observe(element.parentElement);
    return () => observer.disconnect();
  }, [active]);
  return { ref, center };
}

export function EvaluationPage() {
  // 마이페이지 평가 완료 ‘더보기’(#116)는 ?tab=completed로 들어온다
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>(searchParams.get('tab') === 'completed' ? 'completed' : 'pending');
  const [expanded, setExpanded] = useState('');
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [reviews, setReviews] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<RatingSort>('created-desc');
  const [sortOpen, setSortOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<{ id: string; rating: number; review: string; originalReview: string } | null>(null);
  /** 숨기기는 이 화면에서만 동작한다(평가 요청 숨기기·평가 지우기 API가 없다) */
  const [hidden, setHidden] = useState<string[]>([]);
  const [snackbar, setSnackbar] = useState<{ kind: Tab; id: string; title: string } | null>(null);
  const column = useColumnCenter(snackbar !== null);
  const queryClient = useQueryClient();
  const session = getSessionGeneration();
  const eligibility = ratingEligibleQuery(session);
  const eligible = useQuery(eligibility);
  const completed = useQuery(myRatingsQuery(session, sort, page));

  const pending: Pending[] = (eligible.data ?? [])
    .filter(({ contentId }) => !hidden.includes(contentId))
    .map(({ contentId, firstClickedAt, content }) => ({
      id: contentId,
      title: content.title,
      poster: content.posterUrl ?? '',
      date: dateLabel(firstClickedAt),
      label: watchedLabel(firstClickedAt),
    }));
  const shown: Completed[] = (completed.data?.items ?? [])
    .filter(({ contentId }) => !hidden.includes(contentId))
    .map(({ contentId, content, rating, reviewText, createdAt }) => ({
      id: contentId,
      title: content.title,
      poster: content.posterUrl ?? '',
      date: dateLabel(createdAt),
      label: '',
      meta: '',
      rating,
      review: reviewText ?? '',
    }));
  const completedCount = completed.data?.totalCount;
  const pageCount = completed.data ? Math.max(1, Math.ceil(completed.data.totalCount / completed.data.pageSize)) : 1;
  const activeQuery = tab === 'pending' ? eligible : completed;

  const save = useMutation({
    mutationFn: ({ id, body }: { id: string; body: SaveRatingBody }) => saveRating(id, body),
    onSuccess: async () => {
      await queryClient.cancelQueries({ queryKey: myRatingsKey(session) });
      await queryClient.invalidateQueries({ queryKey: myRatingsKey(session), refetchType: 'none' });
      setExpanded('');
      setEditing(null);
      setPage(1);
      setTab('completed');
      await Promise.allSettled([
        queryClient.invalidateQueries({ queryKey: eligibility.queryKey }),
        queryClient.fetchQuery(myRatingsQuery(session, sort, 1)),
      ]);
    },
  });
  const saveErrorFor = (id: string) => (save.isError && save.variables.id === id ? errorMessage(save.error) : undefined);

  const changeTab = (next: string) => {
    setTab(next as Tab);
    setSortOpen(false);
  };
  const hide = (kind: Tab, item: { id: string; title: string }) => {
    setHidden((ids) => [...ids, item.id]);
    setSnackbar({ kind, id: item.id, title: item.title });
    if (kind === 'pending') setExpanded((value) => (value === item.id ? '' : value));
    else setEditing((draft) => (draft?.id === item.id ? null : draft));
  };
  const undo = () => {
    if (!snackbar) return;
    setHidden((ids) => ids.filter((id) => id !== snackbar.id));
    setSnackbar(null);
  };
  const submit = (item: Pending) => {
    const rating = ratings[item.id] ?? 0;
    const review = reviews[item.id] ?? '';
    if (!rating || reviewError(review) || save.isPending) return;
    save.mutate({ id: item.id, body: { rating, ...(review && { reviewText: normalizeReview(review) }) } });
  };
  const startEdit = (item: Completed) => {
    save.reset();
    setEditing({ id: item.id, rating: item.rating, review: item.review, originalReview: item.review });
  };
  const saveEdit = () => {
    if (!editing?.rating || reviewError(editing.review) || save.isPending) return;
    const { id, rating, review, originalReview } = editing;
    // 한줄평을 건드리지 않았으면 보내지 않아 그대로 두고, 지웠으면 null로 지운다
    save.mutate({ id, body: { rating, ...(review !== originalReview && { reviewText: review ? normalizeReview(review) : null }) } });
  };
  const listStatus = (empty: boolean, title: string): ReactNode => {
    if (activeQuery.isError) return <LoadError error={activeQuery.error} onRetry={() => void activeQuery.refetch()} />;
    if (activeQuery.isPending) return <StateView kind="loading" />;
    if (empty) return <StateView kind="empty" title={title} />;
    return null;
  };

  const tabs = [
    { key: 'pending', label: eligible.isSuccess ? `평가 대기 ${pending.length}` : '평가 대기' },
    { key: 'completed', label: completedCount === undefined ? '평가 완료' : `평가 완료 ${completedCount}` },
  ];

  return (
    <div ref={column.ref} className={styles.page}>
      <header className={styles.header}>
        <h1>평가</h1>
      </header>
      <div className={styles.tabRow}>
        <TabList label="평가 상태" tabs={tabs} value={tab} idPrefix="evaluation" onChange={changeTab} />
        {tab === 'completed' && (
          <div className={styles.sort}>
            <Button
              variant="tertiary"
              size="s"
              trailingIcon={sortOpen ? 'chevron-up' : 'chevron-down'}
              aria-haspopup="menu"
              aria-expanded={sortOpen}
              onClick={() => setSortOpen((value) => !value)}
            >
              {SORTS[sort]}
            </Button>
            {sortOpen && (
              <div className={styles.sortMenu}>
                <Menu
                  label="정렬"
                  items={Object.entries(SORTS).map(([key, label]) => ({ key, label: label as string }))}
                  value={sort}
                  onSelect={(key) => {
                    setSort(key as RatingSort);
                    setPage(1);
                    setSortOpen(false);
                  }}
                  onClose={() => setSortOpen(false)}
                />
              </div>
            )}
          </div>
        )}
      </div>
      {tab === 'pending' ? (
        <section id="evaluation-panel-pending" role="tabpanel" aria-labelledby="evaluation-tab-pending" className={styles.list}>
          {listStatus(pending.length === 0, '평가할 수 있는 작품이 아직 없어요.')}
          {eligible.data &&
            pending.map((item) => {
              const isOpen = expanded === item.id;
              return (
                <article key={item.id} className={cx(styles.card, isOpen && styles.open)}>
                  <Poster src={item.poster || undefined} alt="" className={styles.thumb} />
                  <div className={styles.main}>
                    <div className={styles.head}>
                      <div className={styles.headline}>
                        <RequestTitle item={item} />
                        <time className={styles.date}>{item.date}</time>
                      </div>
                      <CardIcons
                        expanded={isOpen}
                        toggleLabel={`${item.title} 평가 ${isOpen ? '접기' : '펼치기'}`}
                        onToggle={() => {
                          if (save.isPending) return;
                          save.reset();
                          setExpanded(isOpen ? '' : item.id);
                        }}
                        closeLabel={`${item.title} 평가 요청 닫기`}
                        onClose={() => !save.isPending && hide('pending', item)}
                      />
                    </div>
                    {isOpen && (
                      <ReviewForm
                        rating={ratings[item.id] ?? 0}
                        review={reviews[item.id] ?? ''}
                        saveError={saveErrorFor(item.id)}
                        onRating={(value) => setRatings((values) => ({ ...values, [item.id]: value }))}
                        onReview={(value) => setReviews((values) => ({ ...values, [item.id]: value }))}
                      />
                    )}
                  </div>
                  {isOpen && (
                    <div className={styles.actions}>
                      <Button
                        size="s"
                        disabled={!ratings[item.id] || Boolean(reviewError(reviews[item.id] ?? '')) || save.isPending}
                        onClick={() => submit(item)}
                      >
                        게시하기
                      </Button>
                    </div>
                  )}
                </article>
              );
            })}
        </section>
      ) : (
        <section id="evaluation-panel-completed" role="tabpanel" aria-labelledby="evaluation-tab-completed" className={styles.list}>
          {listStatus(shown.length === 0, '아직 작성한 평가가 없어요.')}
          {shown.map((item) => (
            <CompletedEvaluationCard
              key={item.id}
              item={item}
              editing={editing?.id === item.id ? editing : null}
              busy={save.isPending}
              saveError={saveErrorFor(item.id)}
              onEdit={() => !save.isPending && startEdit(item)}
              onCancel={() => !save.isPending && setEditing(null)}
              onChange={(draft) => setEditing((current) => current && { ...current, ...draft })}
              onSave={saveEdit}
              onRemove={() => !save.isPending && hide('completed', item)}
            />
          ))}
          {completed.data && (
            <div className={styles.pagination}>
              <Pagination page={page} total={pageCount} onChange={setPage} />
            </div>
          )}
        </section>
      )}
      {snackbar && (
        <div
          className={styles.snackbar}
          style={column.center === null ? undefined : ({ '--snackbar-center': `${column.center}px` } as CSSProperties)}
        >
          <Snackbar
            message={snackbar.kind === 'pending' ? `‘${snackbar.title}’ 평가 요청을 지웠어요` : `‘${snackbar.title}’ 평가를 지웠어요`}
            actionLabel="되돌리기"
            onAction={undo}
          />
        </div>
      )}
    </div>
  );
}
