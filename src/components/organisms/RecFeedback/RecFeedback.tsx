import { Chip } from '@/components/atoms/Chip';
import { IconButton } from '@/components/atoms/IconButton';
import { cx } from '@/lib/cx';
import styles from './RecFeedback.module.css';

export type RecFeedbackValue = 'liked' | 'disliked' | null;

export const REC_FEEDBACK_REASONS = ['상황에 안 맞아요', '취향이 아니에요', '이미 본 작품이에요', '다른 걸로 다시'] as const;

export interface RecFeedbackProps {
  value?: RecFeedbackValue;
  onChange?: (value: RecFeedbackValue) => void;
  /** 좋아요를 눌렀을 때 옆에 보이는 안내. 빈 문자열이면 숨긴다 */
  likedMessage?: string;
  /** 별로예요를 눌렀을 때 보이는 이유 칩. 빈 배열이면 이유 줄을 숨긴다 */
  reasons?: readonly string[];
  /** 고른 이유. 같은 칩을 다시 누르면 onReason(null) */
  reason?: string | null;
  onReason?: (reason: string | null) => void;
}

/** Figma의 Rec Feedback (7:3339) · State = Default / Liked / Disliked */
export function RecFeedback({
  value = null,
  onChange,
  likedMessage = '좋아요, 다음에도 이런 식으로 골라볼게요.',
  reasons = REC_FEEDBACK_REASONS,
  reason = null,
  onReason,
}: RecFeedbackProps) {
  const pick = (next: Exclude<RecFeedbackValue, null>) => onChange?.(value === next ? null : next);
  return (
    <div className={styles.feedback}>
      <div className={styles.row}>
        <span className={styles.label}>이 추천 어땠어요?</span>
        <IconButton
          icon="like"
          label="좋아요"
          size="s"
          className={cx(styles.vote, value === 'liked' && styles.active)}
          aria-pressed={value === 'liked'}
          onClick={() => pick('liked')}
        />
        <IconButton
          icon="dislike"
          label="별로예요"
          size="s"
          className={cx(styles.vote, value === 'disliked' && styles.active)}
          aria-pressed={value === 'disliked'}
          onClick={() => pick('disliked')}
        />
        {value === 'liked' && likedMessage && (
          <span className={styles.message} role="status">
            {likedMessage}
          </span>
        )}
      </div>
      {value === 'disliked' && reasons.length > 0 && (
        <div className={styles.reasons} role="group" aria-label="어떤 점이 아쉬웠어요?">
          <span className={styles.reasonsLabel} aria-hidden="true">
            어떤 점이 아쉬웠어요?
          </span>
          {reasons.map((item) => (
            <Chip
              key={item}
              size="s"
              state={item === reason ? 'selected' : 'default'}
              onClick={() => onReason?.(item === reason ? null : item)}
            >
              {item}
            </Chip>
          ))}
        </div>
      )}
    </div>
  );
}
