import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import type { OttService } from '@/components/atoms/OttLogo';
import { Poster } from '@/components/atoms/Poster';
import { OttLogos } from '@/components/molecules/OttLogos';
import { cx } from '@/lib/cx';
import styles from './RecCard.module.css';

export interface RecCardProps {
  /** result는 Figma의 Rec Card · 추천 결과(7:3496), single은 Rec Card · 단일 추천(7:3526) */
  variant?: 'result' | 'single';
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
  /** 유사 취향 사용자의 실제 반응. 데이터가 없으면 빈 상태를 보여주고 영역은 유지한다 */
  reaction?: string | null;
  /** 반응 영역 제목. Figma 추천 결과 카드는 '작품을 본 사람들의 반응' */
  reactionLabel?: string;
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

export function RecCard({
  variant = 'single',
  title,
  rating,
  meta,
  plot,
  reason,
  reasonLabel = 'AI 추천 근거',
  services,
  stillSrc,
  reaction,
  reactionLabel = '비슷한 취향 사용자의 반응',
  ctaLabel = '보러 가기',
  onDismiss,
  onDetail,
  watchBusy = false,
  watchUnavailable = false,
  onWatch,
}: RecCardProps) {
  const why = (
    <p className={styles.why}>
      <span className={styles.dot} aria-hidden="true" />
      {reason}
    </p>
  );
  return (
    <article className={cx(styles.card, styles[variant])}>
      {variant === 'result' && <div className={styles.whyTop}>{why}</div>}
      <div className={styles.still}>
        <Poster src={stillSrc} alt={`${title} 이미지`} className={styles.poster} />
        <button type="button" className={styles.detail} onClick={onDetail}>
          작품 상세보기
        </button>
      </div>
      <div className={styles.body}>
        <div className={styles.info}>
          <div className={styles.heading}>
            <h3 className={styles.title}>{title}</h3>
            {rating && (
              <span className={styles.rating}>
                {/* TODO(icon): star (채운 별). icons.ts에 없어 star-outline으로 대신한다 */}
                <Icon name="star-outline" size="s" className={styles.star} />
                {rating}
              </span>
            )}
          </div>
          <div className={styles.meta}>
            <span>{meta}</span>
            <OttLogos services={services} />
          </div>
          <p className={styles.plot}>{plot}</p>
        </div>
        <div className={styles.actions}>
          {variant === 'single' && (
            <div className={styles.box}>
              <span className={styles.boxLabel}>{reasonLabel}</span>
              {why}
            </div>
          )}
          <div className={styles.box}>
            <span className={styles.boxLabel}>{reactionLabel}</span>
            {reaction ? <q className={styles.reaction}>{reaction}</q> : <p className={styles.noReaction}>아직 반응 데이터가 없습니다</p>}
          </div>
          {watchUnavailable && <p className={styles.noWatch}>지금 볼 수 있는 곳을 찾지 못했어요</p>}
          {!watchUnavailable && (
            // TODO(merge): Figma CTA는 Button Type=Secondary(button-cta 토큰). Button 정비가 합쳐지면 모양이 맞춰진다
            <Button variant="secondary" size="l" className={styles.cta} disabled={watchBusy} onClick={onWatch}>
              {ctaLabel}
            </Button>
          )}
          {onDismiss && (
            <button type="button" className={styles.dismiss} onClick={onDismiss}>
              추천 안받을래요
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
