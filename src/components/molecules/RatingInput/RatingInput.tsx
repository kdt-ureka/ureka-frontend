import { useRef, type KeyboardEvent } from 'react';
import { Icon } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import styles from './RatingInput.module.css';

const SCORES = [1, 2, 3, 4, 5] as const;

export interface RatingInputProps {
  /** 0은 미평가 */
  value?: number;
  label?: string;
  onChange?: (value: number) => void;
}

export function RatingInput({ value = 0, label = '별점', onChange }: RatingInputProps) {
  const groupRef = useRef<HTMLDivElement>(null);
  const rounded = Math.min(5, Math.max(0, Math.round(value)));

  const handleKeyDown = (event: KeyboardEvent) => {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const stars = Array.from(groupRef.current?.querySelectorAll<HTMLElement>('[role="radio"]') ?? []);
    const focused = stars.indexOf(document.activeElement as HTMLElement) + 1;
    // 미평가일 때 첫 별의 포커스는 아직 1점을 고른 것이 아니다
    const from = rounded === 0 && focused <= 1 ? 0 : focused || rounded;
    const next = from + step;
    if (next < 1 || next > 5) return;
    onChange?.(next);
    stars[next - 1]?.focus();
  };

  return (
    <div ref={groupRef} role="radiogroup" aria-label={label} className={styles.group} onKeyDown={handleKeyDown}>
      {SCORES.map((score) => (
        <button
          key={score}
          type="button"
          role="radio"
          aria-checked={score === rounded}
          aria-label={`${score}점`}
          tabIndex={score === (rounded || 1) ? 0 : -1}
          className={cx(styles.star, score <= rounded && styles.filled)}
          onClick={() => onChange?.(score === rounded ? 0 : score)}
        >
          <Icon name="star-outline" size="l" />
        </button>
      ))}
    </div>
  );
}
