import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { getSessionGeneration } from '@/app/api/session';
import type { RatingSort, SaveRatingBody } from '@/app/api/contract';
import { Button } from '@/components/atoms/Button';
import { IconButton } from '@/components/atoms/IconButton';
import { Poster } from '@/components/atoms/Poster';
import { VisuallyHidden } from '@/components/atoms/VisuallyHidden';
import { RatingInput } from '@/components/molecules/RatingInput';
import { RatingStar } from '@/components/molecules/RatingStar';
import { Snackbar } from '@/components/molecules/Snackbar';
import { TextArea } from '@/components/molecules/TextArea';
import { StateView } from '@/components/molecules/StateView';
import { LoadError } from '@/features/shared/LoadError';
import { errorMessage } from '@/features/shared/errors';
import { countChars } from '@/features/validation';
import { myRatingsKey, myRatingsQuery, ratingEligibleQuery, saveRating } from './api';
import { Menu } from '@/components/organisms/Menu';
import { Pagination } from '@/components/organisms/Pagination';
import { TabList } from '@/components/organisms/TabList';
import { cx } from '@/lib/cx';
import styles from './EvaluationPage.module.css';

type Tab = 'pending' | 'completed';

const SORTS = {
  'created-desc': '작성순',
  'rating-desc': '내 별점 높은순',
  'rating-asc': '내 별점 낮은순',
  'release-desc': '신작순',
} satisfies Record<RatingSort, string>;
const REVIEW_MAX = 200;
const ratingDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });
const dateLabel = (iso: string) => ratingDate.format(new Date(iso)).replaceAll('-', '/');

type CardItem = { id: string; title: string; poster?: string; date: string };
type Completed = CardItem & { rating: number; review: string };

function normalizeReview(review: string) {
  return review.normalize('NFC').replace(/^\p{White_Space}+|\p{White_Space}+$/gu, '');
}

function reviewError(review: string) {
  if (/[^\P{Cc}\r\n]|[\uD800-\uDFFF]/u.test(review)) return '탭과 제어 문자는 한줄평에 넣을 수 없어요.';
  if (!review) return undefined;
  const length = countChars(normalizeReview(review));
  if (length < 1 || length > REVIEW_MAX) return '한줄평은 1~200자로 입력해 주세요.';
}
const REVIEW_HELPER = '어떤 순간에 보면 좋을지 함께 적어주세요';
const REVIEW_PLACEHOLDER = '예) 퇴근길에 한 화씩 끊어 보기 딱 좋았어요';

function starFill(score: number, value: number) {
  if (value >= score) return 'full';
  if (value >= score - 0.5) return 'half';
  return 'empty';
}

/** 평가 완료 카드의 읽기 전용 별점(Figma: 별 20 · 간격 2.5 + 점수) */
function RatingSummary({ value }: { value: number }) {
  return (
    <div className={styles.ratingSummary}>
      <span className={styles.miniStars} role="img" aria-label={`별점 ${value.toFixed(1)}점`}>
        {[1, 2, 3, 4, 5].map((score) => (
          <RatingStar key={score} fill={starFill(score, value)} className={styles.miniStar} />
        ))}
      </span>
      <span className={styles.score} aria-hidden="true">
        {value.toFixed(1)}
      </span>
    </div>
  );
}

interface ReviewFormProps {
  rating: number;
  review: string;
  onRating: (value: number) => void;
  onReview: (value: string) => void;
  saveError?: string;
  children: ReactNode;
}

/** 펼친 카드의 본문: 별점 평가 + 리뷰 + 버튼 줄 (EVAL-001 펼침, EVAL-002 수정 공용) */
function ReviewForm({ rating, review, onRating, onReview, saveError, children }: ReviewFormProps) {
  return (
    <div className={styles.body}>
      <div className={styles.ratingField}>
        <p className={styles.hint} aria-hidden="true">
          별점 평가
        </p>
        <RatingInput label="별점 평가" allowHalf value={rating} onChange={onRating} />
      </div>
      <TextArea
        label="리뷰"
        helper={REVIEW_HELPER}
        placeholder={REVIEW_PLACEHOLDER}
        error={reviewError(review)}
        counter={{ length: countChars(normalizeReview(review)), maxLength: REVIEW_MAX }}
        value={review}
        onChange={(event) => onReview(event.target.value)}
      />
      {saveError && (
        <p role="alert" className={styles.hint}>
          {saveError}
        </p>
      )}
      <div className={styles.actions}>{children}</div>
    </div>
  );
}

function CardHeader({
  item,
  title,
  expanded,
  toggleLabel,
  onToggle,
}: {
  item: CardItem;
  title: string;
  expanded: boolean;
  toggleLabel: string;
  onToggle: () => void;
}) {
  return (
    <div className={styles.cardHeader}>
      <Poster src={item.poster} alt="" className={styles.thumb} />
      <div className={styles.headline}>
        <strong className={styles.title}>{title}</strong>
        <time className={styles.date}>{item.date}</time>
      </div>
      <IconButton
        icon={expanded ? 'chevron-up' : 'chevron-down'}
        label={toggleLabel}
        variant="secondary"
        size="m"
        aria-expanded={expanded}
        className={styles.toggle}
        onClick={onToggle}
      />
    </div>
  );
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
  const [tab, setTab] = useState<Tab>('pending');
  const [expanded, setExpanded] = useState('');
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [reviews, setReviews] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<RatingSort>('created-desc');
  const [sortOpen, setSortOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<{ id: string; rating: number; review: string; originalReview: string } | null>(null);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [snackbar, setSnackbar] = useState<CardItem | null>(null);
  const column = useColumnCenter(snackbar !== null);
  const queryClient = useQueryClient();
  const session = getSessionGeneration();
  const eligibility = ratingEligibleQuery(session);
  const eligible = useQuery(eligibility);
  const completed = useQuery(myRatingsQuery(session, sort, page));

  const pending = (eligible.data ?? [])
    .filter(({ contentId }) => !dismissed.includes(contentId))
    .map(({ contentId, firstClickedAt, content }) => ({
      id: contentId,
      title: content.title,
      poster: content.posterUrl ?? undefined,
      date: dateLabel(firstClickedAt),
    }));
  const shown = (completed.data?.items ?? []).map(({ contentId, content, rating, reviewText, createdAt }) => ({
    id: contentId,
    title: content.title,
    poster: content.posterUrl ?? undefined,
    date: dateLabel(createdAt),
    rating,
    review: reviewText ?? '',
  }));
  const completedCount = completed.data?.totalCount;
  const pageCount = completed.data ? Math.ceil(completed.data.totalCount / completed.data.pageSize) : 0;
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

  const changeTab = (next: string) => {
    setTab(next as Tab);
    setSortOpen(false);
  };
  const remove = (item: CardItem) => {
    setDismissed((items) => [...items, item.id]);
    setSnackbar(item);
    setExpanded((value) => (value === item.id ? '' : value));
  };
  const submit = (item: CardItem) => {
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
    save.mutate({ id, body: { rating, ...(review !== originalReview && { reviewText: review ? normalizeReview(review) : null }) } });
  };
  const saveErrorFor = (id: string) => (save.isError && save.variables.id === id ? errorMessage(save.error) : undefined);
  const listStatus = (empty: boolean, title: string) => {
    if (activeQuery.isError) return <LoadError error={activeQuery.error} onRetry={() => void activeQuery.refetch()} />;
    if (activeQuery.isPending) return <StateView kind="loading" />;
    if (empty) return <StateView kind="empty" title={title} />;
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
                  items={Object.entries(SORTS).map(([key, label]) => ({ key, label }))}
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
                <article key={item.id} className={cx(styles.card, styles.requestCard, isOpen && styles.open)}>
                  <CardHeader
                    item={item}
                    title={`‘${item.title}’ 어땠어요?`}
                    expanded={isOpen}
                    toggleLabel={`${item.title} 평가 ${isOpen ? '접기' : '펼치기'}`}
                    onToggle={() => {
                      if (save.isPending) return;
                      save.reset();
                      setExpanded(isOpen ? '' : item.id);
                    }}
                  />
                  <IconButton
                    icon="close"
                    label={`${item.title} 평가 요청 닫기`}
                    disabled={save.isPending}
                    variant="ghost"
                    size="s"
                    className={styles.dismiss}
                    onClick={() => remove(item)}
                  />
                  {isOpen && (
                    <ReviewForm
                      rating={ratings[item.id] ?? 0}
                      review={reviews[item.id] ?? ''}
                      saveError={saveErrorFor(item.id)}
                      onRating={(value) => setRatings((values) => ({ ...values, [item.id]: value }))}
                      onReview={(value) => setReviews((values) => ({ ...values, [item.id]: value }))}
                    >
                      <Button
                        size="s"
                        disabled={!ratings[item.id] || Boolean(reviewError(reviews[item.id] ?? '')) || save.isPending}
                        onClick={() => submit(item)}
                      >
                        게시하기
                      </Button>
                    </ReviewForm>
                  )}
                </article>
              );
            })}
        </section>
      ) : (
        <section id="evaluation-panel-completed" role="tabpanel" aria-labelledby="evaluation-tab-completed" className={styles.list}>
          {listStatus(shown.length === 0, '아직 작성한 평가가 없어요.')}
          {completedCount !== undefined && <VisuallyHidden>총 {completedCount}편</VisuallyHidden>}
          {shown.map((item) =>
            editing?.id === item.id ? (
              <article key={item.id} className={cx(styles.card, styles.open, styles.editCard)}>
                <CardHeader
                  item={item}
                  title={item.title}
                  expanded
                  toggleLabel={`${item.title} 수정 닫기`}
                  onToggle={() => !save.isPending && setEditing(null)}
                />
                <ReviewForm
                  rating={editing.rating}
                  review={editing.review}
                  saveError={saveErrorFor(item.id)}
                  onRating={(rating) => setEditing((draft) => draft && { ...draft, rating })}
                  onReview={(review) => setEditing((draft) => draft && { ...draft, review })}
                >
                  <Button variant="tertiary" size="s" disabled={save.isPending} onClick={() => setEditing(null)}>
                    취소
                  </Button>
                  <Button size="s" disabled={!editing.rating || Boolean(reviewError(editing.review)) || save.isPending} onClick={saveEdit}>
                    저장
                  </Button>
                </ReviewForm>
              </article>
            ) : (
              <article key={item.id} className={cx(styles.card, styles.completedCard)}>
                <Poster src={item.poster} alt="" className={styles.thumb} />
                <div className={styles.content}>
                  <div className={styles.top}>
                    <div className={styles.headline}>
                      <strong className={styles.title}>{item.title}</strong>
                      <time className={styles.date}>{item.date}</time>
                    </div>
                    <Button
                      variant="ghost"
                      size="s"
                      aria-label={`${item.title} 평가 수정`}
                      disabled={save.isPending}
                      onClick={() => startEdit(item)}
                    >
                      수정
                    </Button>
                  </div>
                  <RatingSummary value={item.rating} />
                  {item.review && <p className={styles.review}>“{item.review}”</p>}
                </div>
              </article>
            ),
          )}
          <div className={styles.pagination}>
            <Pagination page={page} total={pageCount} onChange={setPage} />
          </div>
        </section>
      )}
      {snackbar && (
        <div
          className={styles.snackbar}
          style={column.center === null ? undefined : ({ '--snackbar-center': `${column.center}px` } as CSSProperties)}
        >
          <Snackbar
            message={`‘${snackbar.title}’ 평가 요청을 숨겼어요`}
            actionLabel="되돌리기"
            onAction={() => {
              setDismissed((items) => items.filter((id) => id !== snackbar.id));
              setSnackbar(null);
            }}
          />
        </div>
      )}
    </div>
  );
}
