import { cx } from '@/lib/cx';
import styles from './RatingStar.module.css';

/** Figma Rating Star 에셋(Star / Star Full)의 32px 별 모양 */
const STAR_PATH =
  'M16 4.66667L19.4667 11.8667L27.3333 12.9333L21.6 18.4L22.9333 26.1333L16 22.5333L9.06667 26.1333L10.4 18.4L4.66667 12.9333L12.5333 11.8667L16 4.66667Z';

export type RatingStarFill = 'empty' | 'half' | 'full';

export interface RatingStarProps {
  fill?: RatingStarFill;
  className?: string;
}

function StarShape({ className }: { className: string }) {
  return (
    <svg className={className} width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d={STAR_PATH} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Figma Rating Star (425:1381). 장식용 별 하나. Empty는 border/strong, Half·Full은 feedback/rating */
export function RatingStar({ fill = 'empty', className }: RatingStarProps) {
  return (
    <span aria-hidden="true" className={cx(styles.star, className)}>
      <StarShape className={styles.empty} />
      {fill !== 'empty' && (
        <span className={cx(styles.fill, fill === 'half' && styles.half)}>
          <StarShape className={styles.full} />
        </span>
      )}
    </span>
  );
}
