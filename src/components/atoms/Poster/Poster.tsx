import { useState } from 'react';
import { Icon } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import styles from './Poster.module.css';

export interface PosterProps {
  /** Figma의 Poster / 연대-번호는 샘플 이미지이므로, 코드에서는 API가 준 주소를 받는다 */
  src?: string;
  fallbackSrc?: string;
  alt: string;
  className?: string;
  loading?: 'eager' | 'lazy';
}

export function Poster({ src, fallbackSrc, alt, className, loading = 'lazy' }: PosterProps) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const [failedFallback, setFailedFallback] = useState<string>();
  const fallback = fallbackSrc !== failedSrc && fallbackSrc !== failedFallback ? fallbackSrc : undefined;
  const activeSrc = src && src !== failedSrc ? src : fallback;
  return activeSrc ? (
    <img
      className={cx(styles.poster, className)}
      src={activeSrc}
      alt={alt}
      loading={loading}
      onError={() => {
        if (activeSrc === src) setFailedSrc(activeSrc);
        else setFailedFallback(activeSrc);
      }}
    />
  ) : (
    <span {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })} className={cx(styles.poster, styles.empty, className)}>
      {/* 그림이 없는 작품이라는 표시. 불러오기에 실패한 것처럼 보이지 않게 한다 */}
      <Icon name="film" size="l" />
    </span>
  );
}
