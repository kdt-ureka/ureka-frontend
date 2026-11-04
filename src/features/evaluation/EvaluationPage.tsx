import { useMemo, useState } from 'react';
import { Icon } from '@/components/atoms/Icon';
import { Poster } from '@/components/atoms/Poster';
import { RatingInput } from '@/components/molecules/RatingInput';
import { Snackbar } from '@/components/molecules/Snackbar';
import { TextArea } from '@/components/molecules/TextArea';
import { cx } from '@/lib/cx';
import { initialCompleted, initialPending, type Pending } from '@/mocks/previewData';
import styles from './EvaluationPage.module.css';

export function EvaluationPage() {
  const [tab, setTab] = useState<'pending' | 'completed'>('pending');
  const [pending, setPending] = useState(initialPending);
  const [completed, setCompleted] = useState(initialCompleted);
  const [expanded, setExpanded] = useState('deadline');
  const [ratings, setRatings] = useState<Record<string, number>>({ deadline: 0 });
  const [reviews, setReviews] = useState<Record<string, string>>({ deadline: '' });
  const [sort, setSort] = useState('작성순');
  const [sortOpen, setSortOpen] = useState(false);
  const [snackbar, setSnackbar] = useState<{ item: Pending; index: number } | null>(null);

  const sorted = useMemo(() => {
    const items = [...completed];
    if (sort === '내 별점 높은순') return items.sort((a, b) => b.rating - a.rating);
    if (sort === '내 별점 낮은순') return items.sort((a, b) => a.rating - b.rating);
    if (sort === '신작순') return items.sort((a, b) => b.date.localeCompare(a.date));
    return items;
  }, [completed, sort]);

  const remove = (item: Pending) => {
    const index = pending.findIndex((value) => value.id === item.id);
    setPending((values) => values.filter((value) => value.id !== item.id));
    setSnackbar({ item, index });
    setExpanded((value) => (value === item.id ? '' : value));
  };
  const submit = (item: Pending) => {
    const rating = ratings[item.id] ?? 0;
    if (!rating) return;
    setPending((values) => values.filter((value) => value.id !== item.id));
    setCompleted((values) => [{ ...item, rating, review: reviews[item.id] ?? '' }, ...values.filter((value) => value.id !== item.id)]);
    setTab('completed');
  };

  return (
    <div className={styles.page}>
      <header>
        <h1>평가</h1>
      </header>
      <div className={styles.tabs} role="tablist" aria-label="평가 상태">
        <button type="button" role="tab" aria-selected={tab === 'pending'} onClick={() => setTab('pending')}>
          평가 대기 {pending.length}
        </button>
        <button type="button" role="tab" aria-selected={tab === 'completed'} onClick={() => setTab('completed')}>
          평가 완료 {completed.length}
        </button>
      </div>
      {tab === 'pending' ? (
        <section className={styles.list} aria-label="평가 대기 목록">
          {pending.map((item) => {
            const isOpen = expanded === item.id;
            return (
              <article key={item.id} className={cx(styles.card, isOpen && styles.open)}>
                <button
                  type="button"
                  className={styles.cardHeader}
                  aria-expanded={isOpen}
                  onClick={() => setExpanded(isOpen ? '' : item.id)}
                >
                  <Poster src={item.poster} alt="" />
                  <strong>
                    {item.label} ‘{item.title}' 어땠어요?
                  </strong>
                  <time>{item.date}</time>
                  <span className={styles.chevron}>
                    <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} />
                  </span>
                </button>
                <button type="button" className={styles.dismiss} aria-label={`${item.title} 평가 요청 닫기`} onClick={() => remove(item)}>
                  ×
                </button>
                {isOpen && (
                  <div className={styles.form}>
                    <label>별점 평가</label>
                    <RatingInput
                      value={ratings[item.id] ?? 0}
                      onChange={(value) => setRatings((values) => ({ ...values, [item.id]: value }))}
                    />
                    <TextArea
                      label="리뷰"
                      placeholder="예) 퇴근길에 한 화씩 끊어 보기 딱 좋았어요"
                      maxLength={200}
                      showCounter
                      value={reviews[item.id] ?? ''}
                      onChange={(event) => setReviews((values) => ({ ...values, [item.id]: event.target.value }))}
                    />
                    <button type="button" className={styles.submit} disabled={!ratings[item.id]} onClick={() => submit(item)}>
                      게시하기
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      ) : (
        <section className={styles.list} aria-label="평가 완료 목록">
          <div className={styles.toolbar}>
            <span>총 {completed.length}편</span>
            <div className={styles.sort}>
              <button type="button" onClick={() => setSortOpen((value) => !value)}>
                {sort}
                <Icon name={sortOpen ? 'chevron-up' : 'chevron-down'} />
              </button>
              {sortOpen && (
                <div className={styles.sortMenu} role="menu">
                  {['작성순', '내 별점 높은순', '내 별점 낮은순', '신작순'].map((option) => (
                    <button
                      type="button"
                      role="menuitem"
                      key={option}
                      className={option === sort ? styles.selected : ''}
                      onClick={() => {
                        setSort(option);
                        setSortOpen(false);
                      }}
                    >
                      {option}
                      {option === sort && <span>✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          {sorted.map((item) => (
            <article key={item.id} className={styles.completedCard}>
              <Poster src={item.poster} alt="" />
              <div>
                <strong>{item.title}</strong>
                <div className={styles.rating}>
                  {'★'.repeat(item.rating)}
                  <span>{'☆'.repeat(5 - item.rating)}</span> <em>{item.rating}.0</em>
                </div>
                {item.review && <p>“{item.review}”</p>}
              </div>
              <time>{item.date}</time>
              <button type="button" className={styles.edit}>
                수정
              </button>
            </article>
          ))}
        </section>
      )}
      {snackbar && (
        <div className={styles.snackbar}>
          <Snackbar
            message={`‘${snackbar.item.title}’ 평가 요청을 지웠어요`}
            actionLabel="되돌리기"
            onAction={() => {
              setPending((values) => {
                const copy = [...values];
                copy.splice(snackbar.index, 0, snackbar.item);
                return copy;
              });
              setSnackbar(null);
            }}
          />
        </div>
      )}
    </div>
  );
}
