import { cx } from '@/lib/cx';
import styles from './EmptyState.module.css';

/** Figma SEARCH-002(4990:46103 · PD 리뷰 #130 12/14) 번개 캐릭터. 시안의 105×103 자른 영역을 2배로 내보냈다 */
export const EMPTY_STATE_IMAGE = '/assets/figma/character/empty-search-bolt.webp';

export interface EmptyStateProps {
  message: string;
  className?: string;
}

/**
 * Figma Empty State(186:6). 검색 결과 없음 등 빈 상태 (SEARCH-002 기준): 걱정하는 마스코트 + 문구 Label/20 text/tertiary.
 * 로딩·오류까지 다루는 공통 표시는 StateView를 쓴다.
 */
export function EmptyState({ message, className }: EmptyStateProps) {
  return (
    <div className={cx(styles.empty, className)}>
      <span className={styles.art} aria-hidden="true">
        <img src={EMPTY_STATE_IMAGE} alt="" />
      </span>
      <p className={styles.message}>{message}</p>
    </div>
  );
}
