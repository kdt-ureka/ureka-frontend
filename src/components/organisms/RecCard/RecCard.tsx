import { useLayoutEffect, useRef, useState } from 'react';
import { Icon } from '@/components/atoms/Icon';
import type { OttService } from '@/components/atoms/OttLogo';
import { Poster } from '@/components/atoms/Poster';
import { OttLogos } from '@/components/molecules/OttLogos';
import { cx } from '@/lib/cx';
import styles from './RecCard.module.css';

export interface RecCardProps {
  title: string;
  /** 외부 평점. 없으면 표시하지 않는다 */
  rating: string | null;
  /** 예: 예능 · 1회 28분 */
  meta: string;
  plot: string;
  reason: string;
  reasonLabel?: string;
  services: OttService[];
  stillSrc?: string;
  ctaLabel?: string;
  /** 넘기면 추천 안받을래요 버튼을 보여준다 */
  onDismiss?: () => void;
  onDetail?: () => void;
  /** 시청처 이동을 준비하는 중이라 다시 누를 수 없다 */
  watchBusy?: boolean;
  /** 볼 수 있는 시청처 링크가 없을 때 CTA 대신 안내한다 */
  watchUnavailable?: boolean;
  onWatch?: () => void;
}

/** 줄거리는 두 줄에서 자르고, 잘렸을 때만 ‘더보기’로 펼친다 */
function Plot({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [clamped, setClamped] = useState(false);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || expanded) return;
    const measure = () => setClamped(element.scrollHeight > element.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text, expanded]);
  return (
    <div className={styles.plotBox}>
      <p ref={ref} className={cx(styles.plot, !expanded && styles.plotClamped)}>
        {/* 둘째 줄 오른쪽만 ‘… 더보기’ 자리로 비운다 */}
        {clamped && !expanded && <span className={styles.moreSpace} aria-hidden="true" />}
        {text}
      </p>
      {clamped && !expanded && (
        <button type="button" className={styles.more} aria-label="줄거리 더보기" onClick={() => setExpanded(true)}>
          <span className={styles.ellipsis} aria-hidden="true">
            …
          </span>
          더보기
        </button>
      )}
    </div>
  );
}

/**
 * Figma REC-001 채팅 추천 카드(4778:18997). 포스터를 카드 배경으로 깔고, 그 위에 ‘작품 상세보기’ 탭과 정보 칸을 올린다.
 * 찜 API가 없어 찜 버튼은 시연용이며 저장하지 않는다(작품 상세와 같다)
 */
export function RecCard({
  title,
  rating,
  meta,
  plot,
  reason,
  reasonLabel = '추천 근거',
  services,
  stillSrc,
  ctaLabel = '보러 가기',
  onDismiss,
  onDetail,
  watchBusy = false,
  watchUnavailable = false,
  onWatch,
}: RecCardProps) {
  const [wished, setWished] = useState(false);
  return (
    <article className={styles.card}>
      <Poster src={stillSrc} alt={`${title} 이미지`} className={styles.poster} />
      <div className={styles.panel}>
        <button type="button" className={styles.detail} onClick={onDetail}>
          작품 상세보기
          <Icon name="link-external" size="s" className={styles.detailIcon} />
        </button>
        {/* Figma 5801:21646: 제목·메타 묶음 222 × 50, 아래 구분선(divider/default) */}
        <div className={styles.summary}>
          <div className={styles.heading}>
            <h3 className={styles.title}>{title}</h3>
            {rating && (
              <span className={styles.rating}>
                <Icon name="star" size="s" className={styles.star} />
                {rating}
              </span>
            )}
          </div>
          <div className={styles.meta}>
            <span>{meta}</span>
            <OttLogos services={services} />
          </div>
        </div>
        {plot && <Plot text={plot} />}
        {/* Figma 5801:21661: 추천 근거 222 × 82, 위 구분선(border/default) */}
        <div className={styles.reason}>
          <span className={styles.reasonLabel}>{reasonLabel}</span>
          <p className={styles.why}>{reason}</p>
        </div>
        <div className={styles.actions}>
          {watchUnavailable ? (
            <p className={styles.noWatch}>지금 볼 수 있는 곳을 찾지 못했어요</p>
          ) : (
            <button type="button" className={styles.cta} disabled={watchBusy} onClick={onWatch}>
              {ctaLabel}
            </button>
          )}
          <button
            type="button"
            className={cx(styles.wish, wished && styles.wished)}
            aria-label={`${title} 찜하기`}
            aria-pressed={wished}
            onClick={() => setWished((value) => !value)}
          >
            <Icon name="heart" size="m" />
          </button>
        </div>
        {onDismiss && (
          <button type="button" className={styles.dismiss} onClick={onDismiss}>
            추천 안받을래요
          </button>
        )}
      </div>
    </article>
  );
}
