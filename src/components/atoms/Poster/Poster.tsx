import { useState } from 'react';
import { Icon } from '@/components/atoms/Icon';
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
  // 주소가 없거나 그림을 못 불러오면 필름 아이콘이 있는 빈 자리를 보여 준다
  const [failedSrc, setFailedSrc] = useState<string>();
  return src && src !== failedSrc ? (
    <img className={cx(styles.poster, className)} src={src} alt={alt} loading={loading} onError={() => setFailedSrc(src)} />
  ) : (
    <span {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })} className={cx(styles.poster, styles.empty, className)}>
      {/* 그림이 없는 작품이라는 표시. 불러오기에 실패한 것처럼 보이지 않게 한다 */}
      <Icon name="film" size="l" />
    </span>
  );
}
