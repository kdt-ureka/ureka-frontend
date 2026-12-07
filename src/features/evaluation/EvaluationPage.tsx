import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { Poster } from '@/components/atoms/Poster';
import { RatingInput } from '@/components/molecules/RatingInput';
import { RatingStar } from '@/components/molecules/RatingStar';
import { Snackbar } from '@/components/molecules/Snackbar';
import { Menu } from '@/components/organisms/Menu';
import { Pagination } from '@/components/organisms/Pagination';
import { TabList } from '@/components/organisms/TabList';
import { useSearchParams } from 'react-router-dom';
import { cx } from '@/lib/cx';
import { initialCompleted, initialPending, type Completed, type Pending } from '@/mocks/previewData';
import styles from './EvaluationPage.module.css';

type Tab = 'pending' | 'completed';

const SORTS = ['작성순', '내 별점 높은순', '내 별점 낮은순', '신작순'] as const;
type Sort = (typeof SORTS)[number];
/** Figma EVAL-002: 한 쪽에 5편, 아래 Pagination */
const PAGE_SIZE = 5;
const REVIEW_MAX = 200;
/** Figma EVAL-001 Box: 도움말 문구가 입력칸 안 안내 문구 자리에 들어간다 */
const REVIEW_PLACEHOLDER = '어떤 순간에 보면 좋을지 함께 적어주세요';

function starFill(score: number, value: number) {
  if (value >= score) return 'full';
  if (value >= score - 0.5) return 'half';
  return 'empty';
}

/** 평가 완료 카드의 읽기 전용 별점(Figma: 별 20 · 간격 2.5 + 점수 EN/Body/Small, 사이 8) */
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

/** 카드 오른쪽 위 원형 24 아이콘 두 개(Figma icon/chevron · icon/close, Size=S, Circle=true), 사이 6. 펼치기는 초록(brand/on-soft) */
function CardIcons({
  expanded,
  toggleLabel,
  onToggle,
  closeLabel,
  onClose,
}: {
  expanded: boolean;
  toggleLabel: string;
  onToggle: () => void;
  closeLabel: string;
  onClose: () => void;
}) {
  return (
    <div className={styles.icons}>
      <button type="button" className={styles.iconButton} aria-label={toggleLabel} aria-expanded={expanded} onClick={onToggle}>
        <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size="s" circle className={styles.toggleIcon} />
      </button>
      <button type="button" className={styles.iconButton} aria-label={closeLabel} onClick={onClose}>
        <Icon name="close" size="s" circle />
      </button>
    </div>
  );
}

interface ReviewFormProps {
  rating: number;
  review: string;
  onRating: (value: number) => void;
  onReview: (value: string) => void;
}

/**
 * 펼친 카드의 별점 + 리뷰 상자 (EVAL-001 펼침·입력시, EVAL-002 수정 공용).
 * 별점 110×20 옆에 점수(아직 없으면 text/disabled), 아래 상자 528×164 안에 글자 수.
 * 상자 테두리는 비었을 때 border/default, 쓰는 중이거나 글이 있으면 border/strong(Figma 입력시)
 */
function ReviewForm({ rating, review, onRating, onReview }: ReviewFormProps) {
  return (
    <div className={styles.form}>
      <div className={styles.ratingRow}>
        <RatingInput label="별점 평가" allowHalf size="s" value={rating} onChange={onRating} />
        <span className={cx(styles.score, !rating && styles.scoreEmpty)} aria-hidden="true">
          {rating.toFixed(1)}
        </span>
      </div>
      <div className={cx(styles.box, review && styles.boxFilled)}>
        <textarea
          className={styles.boxInput}
          aria-label="리뷰"
          placeholder={REVIEW_PLACEHOLDER}
          maxLength={REVIEW_MAX}
          value={review}
          onChange={(event) => onReview(event.target.value)}
        />
        <span className={styles.counter} aria-hidden="true">
          {review.length}/{REVIEW_MAX}
        </span>
      </div>
    </div>
  );
}

/** 평가 요청 제목: 앞뒤 문구는 Body/Medium, 따옴표 친 작품 이름만 Title/19 (Figma EVAL-001) */
function RequestTitle({ item }: { item: Pending }) {
  return (
    <strong className={styles.requestTitle}>
      {item.label && `${item.label} `}
      <span className={styles.requestName}>‘{item.title}’</span> 어땠어요?
    </strong>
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
  // 마이페이지 평가 완료 ‘더보기’(#116)는 ?tab=completed로 들어온다
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>(searchParams.get('tab') === 'completed' ? 'completed' : 'pending');
  const [pending, setPending] = useState(initialPending);
  const [completed, setCompleted] = useState(initialCompleted);
  const [expanded, setExpanded] = useState('');
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [reviews, setReviews] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<Sort>('작성순');
  const [sortOpen, setSortOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<{ id: string; rating: number; review: string } | null>(null);
  /** 지운 카드를 되돌리기 위해 어느 목록의 몇 번째였는지 기억한다 */
  const [snackbar, setSnackbar] = useState<
    { kind: 'pending'; item: Pending; index: number } | { kind: 'completed'; item: Completed; index: number } | null
  >(null);
  const column = useColumnCenter(snackbar !== null);

  const sorted = useMemo(() => {
    const items = [...completed];
    if (sort === '내 별점 높은순') return items.sort((a, b) => b.rating - a.rating);
    if (sort === '내 별점 낮은순') return items.sort((a, b) => a.rating - b.rating);
    if (sort === '신작순') return items.sort((a, b) => b.date.localeCompare(a.date));
    return items;
  }, [completed, sort]);
  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const shown = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const changeTab = (next: string) => {
    setTab(next as Tab);
    setSortOpen(false);
  };
  const remove = (item: Pending) => {
    const index = pending.findIndex((value) => value.id === item.id);
    setPending((values) => values.filter((value) => value.id !== item.id));
    setSnackbar({ kind: 'pending', item, index });
    setExpanded((value) => (value === item.id ? '' : value));
  };
  /** Figma EVAL-002 평가 완료 카드의 닫기(×). 평가 API가 없어 이 화면의 목록에서만 지운다 */
  const removeCompleted = (item: Completed) => {
    const index = completed.findIndex((value) => value.id === item.id);
    setCompleted((values) => values.filter((value) => value.id !== item.id));
    setSnackbar({ kind: 'completed', item, index });
    setEditing((draft) => (draft?.id === item.id ? null : draft));
  };
  const undo = () => {
    if (!snackbar) return;
    const restore = <T,>(values: T[], item: T, index: number) => {
      const copy = [...values];
      copy.splice(index, 0, item);
      return copy;
    };
    if (snackbar.kind === 'pending') setPending((values) => restore(values, snackbar.item, snackbar.index));
    else setCompleted((values) => restore(values, snackbar.item, snackbar.index));
    setSnackbar(null);
  };
  const submit = (item: Pending) => {
    const rating = ratings[item.id] ?? 0;
    if (!rating) return;
    setPending((values) => values.filter((value) => value.id !== item.id));
    setCompleted((values) => [
      { ...item, rating, review: reviews[item.id] ?? '', meta: '' },
      ...values.filter((value) => value.id !== item.id),
    ]);
    setPage(1);
    setTab('completed');
  };
  const startEdit = (item: Completed) => setEditing({ id: item.id, rating: item.rating, review: item.review });
  const saveEdit = () => {
    if (!editing?.rating) return;
    setCompleted((values) =>
      values.map((value) => (value.id === editing.id ? { ...value, rating: editing.rating, review: editing.review } : value)),
    );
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
      <div className={styles.tabRow}>
        <TabList label="평가 상태" tabs={tabs} value={tab} idPrefix="evaluation" onChange={changeTab} />
        {tab === 'completed' && <p className={styles.total}>총 {completed.length}편</p>}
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
        )}
      </div>
      {tab === 'pending' ? (
        <section id="evaluation-panel-pending" role="tabpanel" aria-labelledby="evaluation-tab-pending" className={styles.list}>
          {pending.map((item) => {
            const isOpen = expanded === item.id;
            return (
              <article key={item.id} className={cx(styles.card, isOpen && styles.open)}>
                <Poster src={item.poster} alt="" className={styles.thumb} />
                <div className={styles.main}>
                  <div className={styles.head}>
                    <div className={styles.headline}>
                      <RequestTitle item={item} />
                      <time className={styles.date}>{item.date}</time>
                    </div>
                    <CardIcons
                      expanded={isOpen}
                      toggleLabel={`${item.title} 평가 ${isOpen ? '접기' : '펼치기'}`}
                      onToggle={() => setExpanded(isOpen ? '' : item.id)}
                      closeLabel={`${item.title} 평가 요청 닫기`}
                      onClose={() => remove(item)}
                    />
                  </div>
                  {isOpen && (
                    <ReviewForm
                      rating={ratings[item.id] ?? 0}
                      review={reviews[item.id] ?? ''}
                      onRating={(value) => setRatings((values) => ({ ...values, [item.id]: value }))}
                      onReview={(value) => setReviews((values) => ({ ...values, [item.id]: value }))}
                    />
                  )}
                </div>
                {isOpen && (
                  <div className={styles.actions}>
                    <Button size="s" disabled={!ratings[item.id]} onClick={() => submit(item)}>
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
          {shown.map((item) => {
            const isOpen = editing?.id === item.id;
            return (
              <article
                key={item.id}
                className={cx(styles.card, styles.completedCard, !item.review && styles.noReview, isOpen && styles.open)}
              >
                <Poster src={item.poster} alt="" className={styles.thumb} />
                <div className={styles.main}>
                  <div className={styles.head}>
                    <div className={styles.headline}>
                      <strong className={cx(styles.title, isOpen && styles.titleOpen)}>{item.title}</strong>
                      <time className={styles.date}>{item.date}</time>
                    </div>
                    <CardIcons
                      expanded={isOpen}
                      toggleLabel={isOpen ? `${item.title} 수정 닫기` : `${item.title} 평가 수정`}
                      onToggle={() => (isOpen ? setEditing(null) : startEdit(item))}
                      closeLabel={`${item.title} 평가 지우기`}
                      onClose={() => removeCompleted(item)}
                    />
                  </div>
                  {isOpen && editing ? (
                    <ReviewForm
                      rating={editing.rating}
                      review={editing.review}
                      onRating={(rating) => setEditing((draft) => draft && { ...draft, rating })}
                      onReview={(review) => setEditing((draft) => draft && { ...draft, review })}
                    />
                  ) : (
                    <div className={styles.summary}>
                      <RatingSummary value={item.rating} />
                      {item.review && <p className={styles.review}>“{item.review}”</p>}
                    </div>
                  )}
                </div>
                {isOpen && (
                  <div className={styles.actions}>
                    <Button variant="tertiary" size="s" onClick={() => setEditing(null)}>
                      취소
                    </Button>
                    <Button size="s" disabled={!editing?.rating} onClick={saveEdit}>
                      저장
                    </Button>
                  </div>
                )}
              </article>
            );
          })}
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
            message={
              snackbar.kind === 'pending' ? `‘${snackbar.item.title}’ 평가 요청을 지웠어요` : `‘${snackbar.item.title}’ 평가를 지웠어요`
            }
            actionLabel="되돌리기"
            onAction={undo}
          />
        </div>
      )}
    </div>
  );
}
