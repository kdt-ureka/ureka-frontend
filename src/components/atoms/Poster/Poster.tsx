import { cx } from '@/lib/cx';
import styles from './Poster.module.css';

export interface PosterProps {
  /** Figma의 Poster / 연대-번호는 샘플 이미지이므로, 코드에서는 API가 준 주소를 받는다 */
  src?: string;
  alt: string;
  className?: string;
  loading?: 'eager' | 'lazy';
}

export function Poster({ src, alt, className, loading = 'lazy' }: PosterProps) {
  return src ? (
    <img className={cx(styles.poster, className)} src={src} alt={alt} loading={loading} />
  ) : (
    <span
      {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })}
      className={cx(styles.poster, styles.empty, className)}
    />
  );
}
