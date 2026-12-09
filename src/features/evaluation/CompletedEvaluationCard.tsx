import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { Poster } from '@/components/atoms/Poster';
import { RatingInput } from '@/components/molecules/RatingInput';
import { RatingStar } from '@/components/molecules/RatingStar';
import { countChars } from '@/features/validation';
import { cx } from '@/lib/cx';
import type { Completed, Pending } from '@/mocks/previewData';
import styles from './EvaluationPage.module.css';

export const REVIEW_MAX = 200;
/** Figma EVAL-001 Box: 도움말 문구가 입력칸 안 안내 문구 자리에 들어간다 */
const REVIEW_PLACEHOLDER = '어떤 순간에 보면 좋을지 함께 적어주세요';

function starFill(score: number, value: number) {
  if (value >= score) return 'full';
  if (value >= score - 0.5) return 'half';
  return 'empty';
}

/** 평가 완료 카드의 읽기 전용 별점(Figma: 별 20 · 간격 2.5 + 점수 EN/Body/Small, 사이 8) */
export function RatingSummary({ value }: { value: number }) {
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
export function CardIcons({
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

/** 한줄평은 NFC로 맞추고 앞뒤 공백을 뺀 뒤 센다(회원별 작품 별점 계약) */
export function normalizeReview(review: string) {
  return review.normalize('NFC').replace(/^\p{White_Space}+|\p{White_Space}+$/gu, '');
}

/** 저장 전에 막을 한줄평 오류. 비어 있으면 한줄평 없이 저장한다 */
export function reviewError(review: string) {
  if (/[^\P{Cc}\r\n]|[\uD800-\uDFFF]/u.test(review)) return '탭과 제어 문자는 한줄평에 넣을 수 없어요.';
  if (!review) return undefined;
  const length = countChars(normalizeReview(review));
  if (length < 1 || length > REVIEW_MAX) return '한줄평은 1~200자로 입력해 주세요.';
}

interface ReviewFormProps {
  rating: number;
  review: string;
  onRating: (value: number) => void;
  onReview: (value: string) => void;
  /** 저장 실패 안내(서버 오류) */
  saveError?: string;
}

/**
 * 펼친 카드의 별점 + 리뷰 상자 (EVAL-001 펼침·입력시, EVAL-002 수정 공용).
 * 별점 110×20 옆에 점수(아직 없으면 text/disabled), 아래 상자 528×164 안에 글자 수.
 * 상자 테두리는 비었을 때 border/default, 쓰는 중이거나 글이 있으면 border/strong(Figma 입력시)
 */
export function ReviewForm({ rating, review, onRating, onReview, saveError }: ReviewFormProps) {
  const message = reviewError(review) ?? saveError;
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
      {message && (
        <p role="alert" className={styles.formError}>
          {message}
        </p>
      )}
    </div>
  );
}

/** 평가 요청 제목: 앞뒤 문구는 Body/Medium, 따옴표 친 작품 이름만 Title/19 (Figma EVAL-001) */
export function RequestTitle({ item }: { item: Pending }) {
  return (
    <strong className={styles.requestTitle}>
      {item.label && `${item.label} `}
      <span className={styles.requestName}>‘{item.title}’</span> 어땠어요?
    </strong>
  );
}

export interface CompletedDraft {
  id: string;
  rating: number;
  review: string;
}

export interface CompletedEvaluationCardProps {
  item: Completed;
  /** 수정 중이면 그 값. 없으면 접힌 카드 */
  editing: CompletedDraft | null;
  onEdit: () => void;
  onCancel: () => void;
  onChange: (draft: CompletedDraft) => void;
  onSave: () => void;
  onRemove: () => void;
  /** 저장 중이면 버튼을 막는다 */
  busy?: boolean;
  saveError?: string;
  /**
   * 'mypage': Figma MYPAGE 평가 완료(4813:34436). 카드는 surface/raised, 펼치면 surface/default + brand/primary 2px 테두리,
   * 제목은 평가 요청 문장(‘어제 본 ‘작품’ 어땠어요?’)
   */
  variant?: 'page' | 'mypage';
}

/** Figma EVAL-002 평가 완료 카드. 평가 화면과 마이페이지 평가 완료 탭이 같이 쓴다 */
export function CompletedEvaluationCard({
  item,
  editing,
  onEdit,
  onCancel,
  onChange,
  onSave,
  onRemove,
  busy = false,
  saveError,
  variant = 'page',
}: CompletedEvaluationCardProps) {
  const isOpen = editing?.id === item.id;
  const mypage = variant === 'mypage';
  return (
    <article
      className={cx(
        styles.card,
        styles.completedCard,
        !item.review && styles.noReview,
        mypage && styles.mypageCard,
        isOpen && styles.open,
      )}
    >
      <Poster src={item.poster} alt="" className={styles.thumb} />
      <div className={styles.main}>
        <div className={styles.head}>
          <div className={styles.headline}>
            {isOpen && mypage ? (
              <RequestTitle item={item} />
            ) : (
              <strong className={cx(styles.title, isOpen && styles.titleOpen)}>{item.title}</strong>
            )}
            <time className={styles.date}>{item.date}</time>
          </div>
          <CardIcons
            expanded={isOpen}
            toggleLabel={isOpen ? `${item.title} 수정 닫기` : `${item.title} 평가 수정`}
            onToggle={isOpen ? onCancel : onEdit}
            closeLabel={`${item.title} 평가 지우기`}
            onClose={onRemove}
          />
        </div>
        {isOpen && editing ? (
          <ReviewForm
            rating={editing.rating}
            review={editing.review}
            saveError={saveError}
            onRating={(rating) => onChange({ ...editing, rating })}
            onReview={(review) => onChange({ ...editing, review })}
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
          <Button variant="tertiary" size="s" disabled={busy} onClick={onCancel}>
            취소
          </Button>
          <Button size="s" disabled={!editing?.rating || Boolean(reviewError(editing?.review ?? '')) || busy} onClick={onSave}>
            저장
          </Button>
        </div>
      )}
    </article>
  );
}
