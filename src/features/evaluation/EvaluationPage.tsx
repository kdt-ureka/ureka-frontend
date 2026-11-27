import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  dateLabel,
  dismissRequest,
  rate,
  restoreRequest,
  usePendingRequests,
  useRatedList,
  whenLabel,
  type ActivityWork,
  type RatingRecord,
  type WatchRecord,
} from '@/app/activity';
import { Button } from '@/components/atoms/Button';
import { IconButton } from '@/components/atoms/IconButton';
import { Poster } from '@/components/atoms/Poster';
import { RatingInput } from '@/components/molecules/RatingInput';
import { RatingStar } from '@/components/molecules/RatingStar';
import { EmptyState } from '@/components/molecules/EmptyState';
import { Snackbar } from '@/components/molecules/Snackbar';
import { TextArea } from '@/components/molecules/TextArea';
import { Menu } from '@/components/organisms/Menu';
import { Pagination } from '@/components/organisms/Pagination';
import { TabList } from '@/components/organisms/TabList';
import { cx } from '@/lib/cx';
import styles from './EvaluationPage.module.css';

type Tab = 'pending' | 'completed';

const SORTS = ['작성순', '내 별점 높은순', '내 별점 낮은순', '신작순'] as const;
type Sort = (typeof SORTS)[number];
/** Figma EVAL-002: 한 쪽에 5편, 아래 Pagination */
const PAGE_SIZE = 5;
const REVIEW_MAX = 200;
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
  children: ReactNode;
}

/** 펼친 카드의 본문: 별점 평가 + 리뷰 + 버튼 줄 (EVAL-001 펼침, EVAL-002 수정 공용) */
function ReviewForm({ rating, review, onRating, onReview, children }: ReviewFormProps) {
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
        maxLength={REVIEW_MAX}
        showCounter
        value={review}
        onChange={(event) => onReview(event.target.value)}
      />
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
  item: ActivityWork & { at: number };
  title: string;
  expanded: boolean;
  toggleLabel: string;
  onToggle: () => void;
}) {
  return (
    <div className={styles.cardHeader}>
      <Poster src={item.posterUrl ?? undefined} alt="" className={styles.thumb} />
      <div className={styles.headline}>
        <strong className={styles.title}>{title}</strong>
        <time className={styles.date}>{dateLabel(item.at)}</time>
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

/**
 * Figma EVAL-001(평가 대기) · EVAL-002(평가 완료).
 * 평가 대기는 보러 가기를 누른 작품만 모은다. 평가 API가 없어 기록과 평가는 이 브라우저에만 저장한다
 */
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
  const pending = usePendingRequests();
  const completed = useRatedList();
  const [tab, setTab] = useState<Tab>('pending');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [reviews, setReviews] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<Sort>('작성순');
  const [sortOpen, setSortOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<{ id: string; rating: number; review: string } | null>(null);
  const [snackbar, setSnackbar] = useState<WatchRecord | null>(null);
  const column = useColumnCenter(snackbar !== null);
  // 처음에는 가장 최근 요청을 펼쳐 둔다(Figma EVAL-001)
  const openId = expanded ?? pending[0]?.contentId ?? '';

  const sorted = useMemo(() => {
    const items = [...completed];
    if (sort === '내 별점 높은순') return items.sort((a, b) => b.rating - a.rating);
    if (sort === '내 별점 낮은순') return items.sort((a, b) => a.rating - b.rating);
    if (sort === '신작순') return items.sort((a, b) => (b.releaseYear ?? 0) - (a.releaseYear ?? 0));
    return items;
  }, [completed, sort]);
  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const shown = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const changeTab = (next: string) => {
    setTab(next as Tab);
    setSortOpen(false);
  };
  const remove = (item: WatchRecord) => {
    dismissRequest(item.contentId);
    setSnackbar(item);
    if (openId === item.contentId) setExpanded('');
  };
  const submit = (item: WatchRecord) => {
    const rating = ratings[item.contentId] ?? 0;
    if (!rating) return;
    rate(item, rating, reviews[item.contentId] ?? '');
    setPage(1);
    setTab('completed');
  };
  const startEdit = (item: RatingRecord) => setEditing({ id: item.contentId, rating: item.rating, review: item.review });
  const saveEdit = (item: RatingRecord) => {
    if (!editing?.rating) return;
    rate(item, editing.rating, editing.review);
    setEditing(null);
  };

  const tabs = [
    { key: 'pending', label: `평가 대기 ${pending.length}` },
    { key: 'completed', label: `평가 완료 ${completed.length}` },
  ];

  return (
    <div ref={column.ref} className={styles.page}>
      <header className={styles.header}>
        <h1>평가</h1>
      </header>
      <TabList label="평가 상태" tabs={tabs} value={tab} idPrefix="evaluation" onChange={changeTab} />
      {tab === 'pending' ? (
        <section id="evaluation-panel-pending" role="tabpanel" aria-labelledby="evaluation-tab-pending" className={styles.list}>
          {pending.length === 0 && <EmptyState message="보러 가기를 누른 작품이 여기에 모여요. 다 보고 나서 별점을 남겨 주세요." />}
          {pending.map((item) => {
            const isOpen = openId === item.contentId;
            return (
              <article key={item.contentId} className={cx(styles.card, styles.requestCard, isOpen && styles.open)}>
                <CardHeader
                  item={item}
                  title={`${whenLabel(item.at)} ‘${item.title}’ 어땠어요?`}
                  expanded={isOpen}
                  toggleLabel={`${item.title} 평가 ${isOpen ? '접기' : '펼치기'}`}
                  onToggle={() => setExpanded(isOpen ? '' : item.contentId)}
                />
                <IconButton
                  icon="close"
                  label={`${item.title} 평가 요청 닫기`}
                  variant="ghost"
                  size="s"
                  className={styles.dismiss}
                  onClick={() => remove(item)}
                />
                {isOpen && (
                  <ReviewForm
                    rating={ratings[item.contentId] ?? 0}
                    review={reviews[item.contentId] ?? ''}
                    onRating={(value) => setRatings((values) => ({ ...values, [item.contentId]: value }))}
                    onReview={(value) => setReviews((values) => ({ ...values, [item.contentId]: value }))}
                  >
                    <Button size="s" disabled={!ratings[item.contentId]} onClick={() => submit(item)}>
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
          <div className={styles.toolbar}>
            <span className={styles.total}>총 {completed.length}편</span>
            <div className={styles.sort}>
              <Button
                variant="tertiary"
                size="s"
                trailingIcon={sortOpen ? 'chevron-up' : 'chevron-down'}
                aria-haspopup="menu"
                aria-expanded={sortOpen}
                onClick={() => setSortOpen((value) => !value)}
              >
                {sort}
              </Button>
              {sortOpen && (
                <div className={styles.sortMenu}>
                  <Menu
                    label="정렬"
                    items={SORTS.map((option) => ({ key: option, label: option }))}
                    value={sort}
                    onSelect={(key) => {
                      setSort(key as Sort);
                      setPage(1);
                      setSortOpen(false);
                    }}
                    onClose={() => setSortOpen(false)}
                  />
                </div>
              )}
            </div>
          </div>
          {completed.length === 0 && <EmptyState message="아직 남긴 평가가 없어요." />}
          {shown.map((item) =>
            editing?.id === item.contentId ? (
              <article key={item.contentId} className={cx(styles.card, styles.open)}>
                <CardHeader
                  item={item}
                  title={item.title}
                  expanded
                  toggleLabel={`${item.title} 수정 닫기`}
                  onToggle={() => setEditing(null)}
                />
                <ReviewForm
                  rating={editing.rating}
                  review={editing.review}
                  onRating={(rating) => setEditing((draft) => draft && { ...draft, rating })}
                  onReview={(review) => setEditing((draft) => draft && { ...draft, review })}
                >
                  <Button variant="tertiary" size="s" onClick={() => setEditing(null)}>
                    취소
                  </Button>
                  <Button size="s" disabled={!editing.rating} onClick={() => saveEdit(item)}>
                    저장
                  </Button>
                </ReviewForm>
              </article>
            ) : (
              <article key={item.contentId} className={cx(styles.card, styles.completedCard)}>
                <Poster src={item.posterUrl ?? undefined} alt="" className={styles.thumb} />
                <div className={styles.content}>
                  <div className={styles.top}>
                    <strong className={cx(styles.title, styles.grow)}>{item.title}</strong>
                    <time className={styles.date}>{dateLabel(item.at)}</time>
                    <Button variant="ghost" size="s" aria-label={`${item.title} 평가 수정`} onClick={() => startEdit(item)}>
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
            <Pagination page={currentPage} total={pageCount} onChange={setPage} />
          </div>
        </section>
      )}
      {snackbar && (
        <div
          className={styles.snackbar}
          style={column.center === null ? undefined : ({ '--snackbar-center': `${column.center}px` } as CSSProperties)}
        >
          <Snackbar
            message={`‘${snackbar.title}’ 평가 요청을 지웠어요`}
            actionLabel="되돌리기"
            onAction={() => {
              restoreRequest(snackbar.contentId);
              setSnackbar(null);
            }}
          />
        </div>
      )}
    </div>
  );
}
