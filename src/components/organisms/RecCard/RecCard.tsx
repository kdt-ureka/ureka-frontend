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

/** 시안 5801:21660: 잘린 글자 바로 뒤에 ‘...’(secondary) + 공백 3칸 + ‘더보기’(primary)를 붙인다 */
const ELLIPSIS = ' ...';
const GAP = '   ';
const MORE = '더보기';

/** 줄거리는 두 줄에서 자르고, 잘렸을 때만 글자 바로 뒤에 ‘... 더보기’를 붙여 펼친다 */
function Plot({ text }: { text: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  /** 두 줄에 들어가는 글자 수. null이면 자르지 않는다 */
  const [cut, setCut] = useState<number | null>(null);
  useLayoutEffect(() => {
    const box = boxRef.current;
    const measure = measureRef.current;
    if (!box || !measure || expanded) return;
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
        if (fits(text.slice(0, mid).trimEnd() + ELLIPSIS + GAP + MORE)) low = mid;
        else high = mid - 1;
      }
      setCut(low);
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, [text, expanded]);
  const clamped = cut !== null && !expanded;
  return (
    <div ref={boxRef} className={styles.plotBox}>
      <p className={styles.plot}>
        {clamped ? (
          <>
            <span aria-hidden="true">{text.slice(0, cut).trimEnd()}</span>
            <span className={styles.srOnly}>{text}</span>
            <span className={styles.ellipsis} aria-hidden="true">
              {ELLIPSIS}
              {GAP}
            </span>
            <button type="button" className={styles.more} aria-label="줄거리 더보기" onClick={() => setExpanded(true)}>
              {MORE}
            </button>
          </>
        ) : (
          text
        )}
      </p>
      {/* 자를 위치를 재는 보이지 않는 복사본(같은 폭·글꼴) */}
      {!expanded && <p ref={measureRef} className={cx(styles.plot, styles.plotMeasure)} aria-hidden="true" />}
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
