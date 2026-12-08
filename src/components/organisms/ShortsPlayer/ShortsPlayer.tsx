import type { ReactNode } from 'react';
import { ActionButton } from '@/components/atoms/ActionButton';
import { MediaScrubber } from '@/components/atoms/MediaScrubber';
import { ShortsInfo, type ShortsInfoProps } from '@/components/molecules/ShortsInfo';
import { cx } from '@/lib/cx';
import styles from './ShortsPlayer.module.css';

export interface ShortsPlayerProps {
  /** 영상 영역. 보통 <video>나 임베드 플레이어를 넣는다 */
  video?: ReactNode;
  info: ShortsInfoProps;
  /** 플레이어 자체 조작 UI가 있으면 설명과 버튼을 영상 아래에 둔다 */
  nativeControls?: boolean;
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
export function ShortsPlayer({
  video,
  info,
  nativeControls = false,
  progress = 0,
  saved = false,
  onSave,
  onShare,
  onDetail,
  className,
}: ShortsPlayerProps) {
  const percent = Math.round(Math.min(Math.max(progress, 0), 1) * 100);
  return (
    <section className={cx(styles.player, nativeControls && styles.nativeControls, className)} aria-label={`${info.title} 숏츠`}>
      <div className={styles.video}>{video}</div>
      {!nativeControls && <div className={styles.scrim} aria-hidden="true" />}
      <div className={styles.overlay}>
        <div className={styles.row}>
          <ShortsInfo {...info} />
          <div className={styles.actions}>
            <ActionButton icon="save" label={saved ? '보관됨' : '보관'} aria-pressed={saved} onClick={onSave} />
            <ActionButton icon="share" label="공유" onClick={onShare} />
            <ActionButton icon="link-external" label="작품 상세" variant="outline" onClick={onDetail} />
          </div>
        </div>
        {!nativeControls && <MediaScrubber value={percent} />}
      </div>
    </section>
  );
}
