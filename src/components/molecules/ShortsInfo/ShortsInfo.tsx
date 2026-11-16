import { useId, useState } from 'react';
import { cx } from '@/lib/cx';
import styles from './ShortsInfo.module.css';

export interface ShortsInfoProps {
  /** 추천 이유. 예: 재밌게 본 ‘오늘도 한끼’와 비슷해요 */
  reason?: string;
  title: string;
  /** 예: ['심리 묘사가 정교한', '로맨스', '드라마'] → 가운뎃점으로 잇는다 */
  tags?: string[];
  description: string;
  /** 넘기면 바깥에서 펼침 상태를 다룬다 */
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
}

/**
 * Figma의 Shorts Info (463:44) · State = Collapsed(줄거리 2줄 + 더 보기, SHORTS-001) / Expanded(전체 + 접기, SHORTS-002).
 * 영상 위에 얹히므로 색은 media/* 토큰이라 라이트 모드에서도 흰색이다.
 */
export function ShortsInfo({
  reason,
  title,
  tags = [],
  description,
  expanded: controlled,
  defaultExpanded = false,
  onExpandedChange,
}: ShortsInfoProps) {
  const [inner, setInner] = useState(defaultExpanded);
  const expanded = controlled ?? inner;
  const descId = useId();
  const toggle = () => {
    const next = !expanded;
    if (controlled === undefined) setInner(next);
    onExpandedChange?.(next);
  };
  return (
    <div className={cx(styles.info, expanded && styles.expanded)}>
      <div className={styles.head}>
        {reason && (
          <p className={styles.reason}>
            <span className={styles.dot} aria-hidden="true" />
            {reason}
          </p>
        )}
        <div className={styles.titleGroup}>
          <h2 className={styles.title}>{title}</h2>
          {tags.length > 0 && <p className={styles.tags}>{tags.join(' · ')}</p>}
        </div>
      </div>
      <div className={styles.descRow}>
        <p id={descId} className={styles.desc}>
          {description}
        </p>
        <button type="button" className={styles.toggle} aria-expanded={expanded} aria-controls={descId} onClick={toggle}>
          {expanded ? '접기' : '더 보기'}
        </button>
      </div>
    </div>
  );
}
