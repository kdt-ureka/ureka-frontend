import type { HTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './MediaScrim.module.css';

/** Figma Media Scrim(435:12). 영상 아래쪽 딤 그라데이션, 투명(23%) → 검정. 모드와 상관없이 고정. 부모 아래쪽에 깔아 쓴다 */
export function MediaScrim({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden="true" {...rest} className={cx(styles.scrim, className)} />;
}
