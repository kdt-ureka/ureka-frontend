import { Link } from 'react-router-dom';
import { cx } from '@/lib/cx';
import styles from './BrandLogo.module.css';
import { FULL_SYMBOL, FULL_VIEWBOX, FULL_WORDMARK, SYMBOL, SYMBOL_VIEWBOX } from './logoPaths';

export interface BrandLogoProps {
  /** Figma Logo Type. full = 심볼+워드마크, symbol = 번개 심볼만 */
  type?: 'full' | 'symbol';
  className?: string;
}

/** 홈으로 가는 유레카 로고. 높이 32 기준, 색은 테마(다크·라이트)에 따라 바뀐다 */
export function BrandLogo({ type = 'full', className }: BrandLogoProps) {
  const full = type === 'full';
  return (
    <Link to="/" className={cx(styles.logo, className)} aria-label="홈으로 이동">
      <svg
        className={styles.svg}
        viewBox={full ? FULL_VIEWBOX : SYMBOL_VIEWBOX}
        width={full ? 181.538 : 32}
        height={32}
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <path className={styles.symbol} d={full ? FULL_SYMBOL : SYMBOL} />
        {full && FULL_WORDMARK.map((d) => <path key={d} className={styles.wordmark} d={d} />)}
      </svg>
    </Link>
  );
}
