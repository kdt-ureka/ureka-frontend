import { type CSSProperties, useId, useLayoutEffect, useRef, useState } from 'react';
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
  /**
   * agent: 에이전트 결과 카드(Figma 6650:55702) 240 × 376. 줄거리 없이 위쪽 정보 칸 높이를 234로 고정하고,
   * 추천 안받을래요는 추천 이유를 펼쳤을 때만 보인다. 기본(chat)은 채팅 추천 카드 240 × 400
   */
  variant?: 'chat' | 'agent';
  /** 가장 잘 맞는 작품(유레카 Pick). 테두리를 border/focus 1.5로 강조한다 */
  highlight?: boolean;
}

/** Figma 6474:25072: 두 줄을 넘으면 잘린 글자 바로 뒤에 ‘...’를 붙인다 */
const ELLIPSIS = ' ...';
/** 제목 한 줄 높이(Figma 22.2) */
const TITLE_LINE = 22.2;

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
 * Figma REC-001 채팅 추천 카드(6159:26393 최종안, PD 리뷰 #126 12/13) 240 × 400.
 * 포스터 240×355를 카드 전체에 깔고, 위에는 그라데이션 위 정보(메타·제목·줄거리·상세보기), 아래에는 추천 이유·버튼 칸을 올린다.
 * 그라데이션은 제목 줄 수를 따라 길어진다(PD 요청 · 한 줄 249, 두 줄 287). 추천 이유는 접어 두고 펼치면 칸이 위로 커진다.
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
  variant = 'chat',
  highlight = false,
}: RecCardProps) {
  const [wished, setWished] = useState(false);
  const [open, setOpen] = useState(false);
  const reasonId = useId();
  const titleRef = useRef<HTMLDivElement>(null);
  /** 제목이 한 줄보다 늘어난 줄 수. 그라데이션을 늘리는 데 쓴다 */
  const [extraLines, setExtraLines] = useState(0);
  useLayoutEffect(() => {
    const line = titleRef.current;
    if (!line) return;
    const measure = () => {
      const lineHeight = parseFloat(getComputedStyle(line).lineHeight) || TITLE_LINE;
      setExtraLines(Math.max(0, Math.round(line.getBoundingClientRect().height / lineHeight) - 1));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(line);
    return () => observer.disconnect();
  }, [title, rating]);
  return (
    <article
      aria-label={title}
      className={cx(styles.card, variant === 'agent' && styles.agent, highlight && styles.highlight)}
      style={{ '--title-extra-lines': extraLines } as CSSProperties}
    >
      <Poster src={stillSrc} alt={`${title} 이미지`} className={styles.poster} />
      {/* Figma 6474:25054: 안쪽 15, 메타 줄 → 8 → 제목·줄거리·상세보기(사이 4).
          PD 리뷰(#126 12/13): 라이트 모드에서도 카드 위쪽은 다크 색을 그대로 쓴다 */}
      <div className={styles.info} data-theme="dark">
        <div className={styles.metaRow}>
          <OttLogos services={services} />
          <span className={styles.meta}>{meta}</span>
        </div>
        <div className={styles.texts}>
          {/* 제목은 길면 줄을 바꾸고, 평점은 마지막 줄 끝에 이어 붙는다 */}
          <div ref={titleRef} className={styles.titleLine}>
            <h3 className={styles.title}>{title}</h3>
            {rating && (
              <span className={styles.rating}>
                <Icon name="star" size="s" className={styles.star} />
                {rating}
              </span>
            )}
          </div>
          {plot && <Plot text={plot} />}
          <button type="button" className={styles.detail} onClick={onDetail} aria-label={`${title} 상세보기`}>
            상세보기
            <Icon name="link-external" size="s" className={styles.detailIcon} />
          </button>
        </div>
      </div>
      {/* Figma 6642:26212(접힘) · 6474:25513(펼침): overlay/dim-strong · 흐림 12.7 · 모서리 16 · 안쪽 15 */}
      <div className={styles.panel}>
        <div className={styles.reason}>
          <button
            type="button"
            className={styles.reasonToggle}
            aria-expanded={open}
            aria-controls={reasonId}
            onClick={() => setOpen((value) => !value)}
          >
            <span className={styles.reasonLabel}>
              {/* Figma icon/logo S: 브랜드 색(다크 #90FF40 · 라이트 #6ACE07) */}
              <svg className={styles.reasonIcon} width={16} height={16} viewBox="0 0 16 16" aria-hidden="true">
                <path d="M14 2.57031L9.52292 8.24136H12.0585L8.09967 13.4296H2L6.38538 7.94217H3.82591L7.88438 2.57031H14Z" />
              </svg>
              {reasonLabel}
            </span>
            <Icon name={open ? 'chevron-up' : 'chevron-down'} size="s" className={styles.chevron} />
          </button>
          <p id={reasonId} className={styles.why} hidden={!open}>
            {reason}
          </p>
        </div>
        <div className={styles.footer}>
          <div className={styles.actions}>
            {/* PD 리뷰(#126, 12/13 · Figma 6650:57246): 볼 수 있는 곳이 없으면 같은 자리에 보러 가기를 비활성으로 둔다 */}
            <button
              type="button"
              className={cx(styles.cta, watchUnavailable && styles.ctaUnavailable)}
              disabled={watchBusy || watchUnavailable}
              aria-describedby={watchUnavailable ? `${reasonId}-no-watch` : undefined}
              onClick={onWatch}
            >
              {ctaLabel}
            </button>
            {watchUnavailable && (
              <span id={`${reasonId}-no-watch`} className={styles.srOnly}>
                지금 볼 수 있는 곳을 찾지 못했어요
              </span>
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
          {onDismiss && (variant === 'chat' || open) && (
            <button type="button" className={styles.dismiss} onClick={onDismiss}>
              추천 안받을래요
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
