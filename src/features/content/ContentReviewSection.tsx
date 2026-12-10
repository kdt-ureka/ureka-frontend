import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Chip } from '@/components/atoms/Chip';
import { Pagination } from '@/components/organisms/Pagination';
import { ReviewCard, type ReviewCardProps } from '@/components/organisms/ReviewCard';
import styles from './ContentDetailPage.module.css';

interface PreviewReview extends ReviewCardProps {
  id: string;
}

const previewReviews: PreviewReview[] = [
  { id: '1', author: '주말극장', score: '5.0', date: '1일 전', body: '평범한 한 끼 뒤에 있는 이야기가 오래 남았어요.', likes: 128 },
  { id: '2', author: '작은 식탁', score: '4.5', date: '2일 전', body: '시장 골목 풍경과 사람들의 이야기가 잘 어울려요.', likes: 95 },
  { id: '3', author: '노란 의자', score: '4.0', date: '3일 전', body: '잠깐 쉬고 싶을 때 편안하게 볼 수 있었어요.', likes: 41 },
  { id: '4', author: '마지막 장면', score: '4.5', date: '4일 전', body: '가게마다 달라지는 분위기가 특히 좋았습니다.', likes: 37 },
  { id: '5', author: '골목 산책', score: '4.0', date: '5일 전', body: '보고 나니 동네 식당에 들러 보고 싶어졌어요.', likes: 24 },
];

type Sort = 'likes' | 'latest' | 'highest' | 'lowest';
const sorts: Array<{ key: Sort; label: string }> = [
  { key: 'likes', label: '공감순' },
  { key: 'latest', label: '최신순' },
  { key: 'highest', label: '별점 높은순' },
  { key: 'lowest', label: '별점 낮은순' },
];
const reviewOrder: Record<Sort, (a: PreviewReview, b: PreviewReview) => number> = {
  likes: (a, b) => b.likes - a.likes,
  latest: (a, b) => Number(a.id) - Number(b.id),
  highest: (a, b) => Number(b.score) - Number(a.score),
  lowest: (a, b) => Number(a.score) - Number(b.score),
};
const PAGE_SIZE = 4;

/** MSW로 이 화면을 검토할 때만 샘플 평가를 표시한다. */
function ReviewPreview() {
  const [sort, setSort] = useState<Sort>('likes');
  const [page, setPage] = useState(1);
  const start = (page - 1) * PAGE_SIZE;
  const reviews = [...previewReviews].sort(reviewOrder[sort]).slice(start, start + PAGE_SIZE);

  return (
    <>
      <div className={styles.reviewComposer}>
        <input aria-label="평가 한마디" placeholder="이 작품을 볼까 고민하는 사람들을 위해 한마디 남겨주세요 (최대 200자)" disabled />
        <Button variant="tertiary" disabled>
          등록
        </Button>
      </div>
      <div className={styles.reviewSort} role="group" aria-label="평가 정렬">
        {sorts.map(({ key, label }) => (
          <Chip
            key={key}
            size="s"
            state={sort === key ? 'selected' : 'default'}
            onClick={() => {
              setSort(key);
              setPage(1);
            }}
          >
            {label}
          </Chip>
        ))}
      </div>
      <div className={styles.reviewList}>
        {reviews.map(({ id, ...review }) => (
          <ReviewCard key={id} {...review} layout="list" />
        ))}
      </div>
      <div className={styles.reviewPagination}>
        <Pagination page={page} total={Math.ceil(previewReviews.length / PAGE_SIZE)} onChange={setPage} />
      </div>
    </>
  );
}

export function ContentReviewSection({ contentId }: { contentId: string }) {
  const preview = import.meta.env.VITE_ENABLE_MSW === 'true' && contentId === 'content-1';
  return (
    <section className={`${styles.section} ${styles.reviews}`} aria-labelledby="review-title">
      <header className={styles.reviewHeader}>
        <h2 id="review-title" className={styles.sectionTitle}>
          평가
        </h2>
        {preview && <p className={styles.reviewCaption}>평가 {previewReviews.length}개 · 시연 데이터</p>}
      </header>
      {preview ? <ReviewPreview /> : <p className={styles.empty}>아직 반응 데이터가 없습니다</p>}
    </section>
  );
}
