import type { ReactNode } from 'react';
import { Button } from '@/components/atoms/Button';
import { ShortsInfo, type ShortsInfoProps } from '@/components/molecules/ShortsInfo';
import { cx } from '@/lib/cx';
import styles from './ShortsPlayer.module.css';

export interface ShortsPlayerProps {
  /** 영상 영역. 보통 <video>나 임베드 플레이어를 넣는다 */
  video?: ReactNode;
  info: ShortsInfoProps;
  /** 재생 진행률 0~1 */
  progress?: number;
  saved?: boolean;
  onSave?: () => void;
  onShare?: () => void;
  onDetail?: () => void;
  className?: string;
}

/**
 * Figma의 Shorts Player (436:29) · 1408×860.
 * 영상 위에 Media Scrim · Shorts Info · Media Progress · Action Button을 얹는다. 영상 위 요소는 media/* 토큰이라 라이트 모드에서도 흰 글자다.
 */
export function ShortsPlayer({ video, info, progress = 0, saved = false, onSave, onShare, onDetail, className }: ShortsPlayerProps) {
  const percent = Math.round(Math.min(Math.max(progress, 0), 1) * 100);
  return (
    <section className={cx(styles.player, className)} aria-label={`${info.title} 숏츠`}>
      <div className={styles.video}>{video}</div>
      <div className={styles.scrim} aria-hidden="true" />
      <div className={styles.overlay}>
        <div className={styles.row}>
          <ShortsInfo {...info} />
          <div className={styles.actions}>
            {/* TODO(merge): ActionButton/MediaScrubber로 교체 — Figma Action Button(96:298) Default · Default · Outline */}
            <Button variant="ghost" leadingIcon="save" className={styles.action} aria-pressed={saved} onClick={onSave}>
              {saved ? '보관됨' : '보관'}
            </Button>
            <Button variant="ghost" leadingIcon="share" className={styles.action} onClick={onShare}>
              공유
            </Button>
            <Button variant="ghost" leadingIcon="link-external" className={cx(styles.action, styles.outline)} onClick={onDetail}>
              작품 상세
            </Button>
          </div>
        </div>
        {/* TODO(merge): ActionButton/MediaScrubber로 교체 — Figma Media Scrubber(437:14) Default 3px */}
        <div
          className={styles.progress}
          role="progressbar"
          aria-label="재생 위치"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div className={styles.fill} style={{ width: `${percent}%` }} />
        </div>
      </div>
    </section>
  );
}
