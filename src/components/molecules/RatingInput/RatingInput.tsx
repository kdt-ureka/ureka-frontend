import { useRef, type KeyboardEvent, type MouseEvent } from 'react';
import { cx } from '@/lib/cx';
import { RatingStar, type RatingStarFill } from '../RatingStar';
import styles from './RatingInput.module.css';

const SCORES = [1, 2, 3, 4, 5] as const;

export interface RatingInputProps {
  /** 0은 미평가. 0.5 단위 값은 반 별로 그린다 */
  value?: number;
  label?: string;
  /** true면 별 왼쪽 절반 클릭과 화살표 키로 0.5 단위 입력을 받는다 */
  allowHalf?: boolean;
  onChange?: (value: number) => void;
  /** m: 별 32 · 간격 4 (기본). s: 별 20 · 간격 2.5 (Figma 평가 카드 안의 Rating Input 110×20) */
  size?: 'm' | 's';
}

/** 0~5, 0.5 단위로 맞춘다 */
const normalize = (value: number) => (Number.isFinite(value) ? Math.min(5, Math.max(0, Math.round(value * 2) / 2)) : 0);

function fillOf(score: number, value: number): RatingStarFill {
  if (value >= score) return 'full';
  if (value >= score - 0.5) return 'half';
  return 'empty';
}

/** Figma Rating Input (7:2860). 별 32px · 간격 4 · Value 0~5(0.5 단위) */
export function RatingInput({ value = 0, label = '별점', allowHalf = false, onChange, size = 'm' }: RatingInputProps) {
  const groupRef = useRef<HTMLDivElement>(null);
  const shown = normalize(value);
  // 라디오 체크는 별 단위다. 반 별(3.5)은 그 별(4점)이 체크된 것으로 본다
  const checkedStar = Math.ceil(shown);
  const step = allowHalf ? 0.5 : 1;

  const handleKeyDown = (event: KeyboardEvent) => {
    const direction =
      event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
    if (direction === 0) return;
    event.preventDefault();
    const stars = Array.from(groupRef.current?.querySelectorAll<HTMLElement>('[role="radio"]') ?? []);
    const focused = stars.indexOf(document.activeElement as HTMLElement) + 1;
    // 미평가일 때 첫 별의 포커스는 아직 1점을 고른 것이 아니다
    const base = allowHalf ? shown : checkedStar;
    const from = checkedStar === 0 && focused <= 1 ? 0 : focused === checkedStar || !focused ? base : focused;
    const next = from + direction * step;
    if (next < step || next > 5) return;
    onChange?.(next);
    stars[Math.ceil(next) - 1]?.focus();
  };

  const handleClick = (score: number) => (event: MouseEvent<HTMLButtonElement>) => {
    let next: number = score;
    if (allowHalf) {
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width > 0 && event.clientX - rect.left < rect.width / 2) next = score - 0.5;
    }
    onChange?.(next === shown ? 0 : next);
  };

  return (
    <div
      ref={groupRef}
      role="radiogroup"
      aria-label={label}
      className={cx(styles.group, size === 's' && styles.small)}
      onKeyDown={handleKeyDown}
    >
      {SCORES.map((score) => {
        const checked = score === checkedStar;
        return (
          <button
            key={score}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={`${score}점`}
            tabIndex={score === (checkedStar || 1) ? 0 : -1}
            className={styles.star}
            onClick={handleClick(score)}
          >
            <RatingStar fill={fillOf(score, shown)} className={cx(size === 's' && styles.smallStar)} />
          </button>
        );
      })}
    </div>
  );
}
