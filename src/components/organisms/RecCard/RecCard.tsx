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

/** Figma 6322:30945: 두 줄을 넘으면 잘린 글자 바로 뒤에 ‘...’를 붙인다 */
const ELLIPSIS = ' ...';

/** 줄거리는 두 줄에서 자른다. 전체 줄거리는 작품 상세에서 본다 */
function Plot({ text }: { text: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLParagraphElement>(null);
  /** 두 줄에 들어가는 글자 수. null이면 자르지 않는다 */
  const [cut, setCut] = useState<number | null>(null);
  useLayoutEffect(() => {
    const box = boxRef.current;
    const measure = measureRef.current;
    if (!box || !measure) return;
    const fit = () => {
      const lineHeight = parseFloat(getComputedStyle(measure).lineHeight) || 18;
      const limit = lineHeight * 2 + 1;
      const fits = (value: string) => {
        measure.textContent = value;
        return measure.scrollHeight <= limit;
      };
      if (fits(text)) {
        setCut(null);
        return;
      }
      let low = 0;
      let high = text.length;
      while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        if (fits(text.slice(0, mid).trimEnd() + ELLIPSIS)) low = mid;
        else high = mid - 1;
      }
      setCut(low);
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, [text]);
  return (
    <div ref={boxRef} className={styles.plotBox}>
      <p className={styles.plot}>
        {cut !== null ? (
          <>
            <span aria-hidden="true">
              {text.slice(0, cut).trimEnd()}
              {ELLIPSIS}
            </span>
            <span className={styles.srOnly}>{text}</span>
          </>
        ) : (
          text
        )}
      </p>
      {/* 자를 위치를 재는 보이지 않는 복사본(같은 폭·글꼴) */}
      <p ref={measureRef} className={cx(styles.plot, styles.plotMeasure)} aria-hidden="true" />
    </div>
  );
}

/**
 * Figma REC-001 채팅 추천 카드(6322:30926, PD 리뷰 #126 12/11 멘토링 반영) 240 × 420.
 * 포스터 240×200 위에 108 지점부터 정보 칸(surface/default · 모서리 16)을 올린다. 줄거리 아래 ‘작품 상세보기’, 그 아래 추천 이유.
 * 찜 API가 없어 찜 버튼은 시연용이며 저장하지 않는다(작품 상세와 같다)
 */
export function RecCard({
  title,
  rating,
  meta,
  plot,
  reason,
  reasonLabel = '추천 이유',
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
        {/* Figma 6322:30930: 제목·메타 묶음 216 × 50, 아래 구분선(divider/default) */}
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
        <div className={styles.body}>
          <div className={styles.about}>
            {plot && <Plot text={plot} />}
            <button type="button" className={styles.detail} onClick={onDetail}>
              작품 상세보기
              <Icon name="link-external" size="s" className={styles.detailIcon} />
            </button>
          </div>
          <div className={styles.bottom}>
            {/* Figma 6322:30953: 추천 이유 216 × 104, 위 구분선(border/default) */}
            <div className={styles.reason}>
              <span className={styles.reasonLabel}>
                <Icon name="sparkle" className={styles.reasonIcon} />
                {reasonLabel}
              </span>
              <p className={styles.why}>{reason}</p>
            </div>
            <div className={styles.footer}>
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
          </div>
        </div>
      </div>
    </article>
  );
}
