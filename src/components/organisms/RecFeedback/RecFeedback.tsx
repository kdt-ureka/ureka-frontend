import { IconButton } from '@/components/atoms/IconButton';
import styles from './RecFeedback.module.css';

export type RecFeedbackValue = 'liked' | 'disliked' | null;

export interface RecFeedbackProps {
  value?: RecFeedbackValue;
  onChange?: (value: RecFeedbackValue) => void;
}

export function RecFeedback({ value = null, onChange }: RecFeedbackProps) {
  const pick = (next: Exclude<RecFeedbackValue, null>) => onChange?.(value === next ? null : next);
  return (
    <div className={styles.feedback}>
      <span className={styles.label}>이 추천 어땠어요?</span>
      <IconButton
        icon="like"
        label="좋아요"
        size="s"
        variant={value === 'liked' ? 'secondary' : 'ghost'}
        aria-pressed={value === 'liked'}
        onClick={() => pick('liked')}
      />
      <IconButton
        icon="dislike"
        label="별로예요"
        size="s"
        variant={value === 'disliked' ? 'secondary' : 'ghost'}
        aria-pressed={value === 'disliked'}
        onClick={() => pick('disliked')}
      />
    </div>
  );
}
