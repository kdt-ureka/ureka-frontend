import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { cx } from '@/lib/cx';
import styles from './MediaScrubber.module.css';

/** Figma Media Scrubber Thumb(437:4). 12px 원, media/accent */
export function MediaScrubberThumb({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cx(styles.thumb, className)} />;
}

export interface MediaScrubberProps {
  /** 진행률 0~100 */
  value: number;
  /** 누르거나 끌거나 방향키로 옮긴 진행률(0~100). 없으면 보기 전용 */
  onSeek?: (value: number) => void;
  /** Figma State 모양을 강제로 보여 줄 때만 쓴다 (스토리·시안 비교용) */
  state?: 'default' | 'hover' | 'dragging';
  label?: string;
  /** 스크린리더가 읽을 현재 위치 (예: 1분 20초) */
  valueText?: string;
  className?: string;
}

const clamp = (value: number) => Math.min(100, Math.max(0, value));

/**
 * Figma Media Scrubber(437:14). 영상 진행 바.
 * Default: 3px, 손잡이 없음 · Hover/Dragging: 4px + 손잡이 12px. 트랙 media/track, 채움 media/accent.
 */
export function MediaScrubber({ value, onSeek, state, label = '재생 위치', valueText, className }: MediaScrubberProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const percent = clamp(value);

  const seekAt = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    onSeek?.(clamp(((clientX - rect.left) / rect.width) * 100));
  };
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!onSeek) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDragging(true);
    seekAt(event.clientX);
  };
  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging) seekAt(event.clientX);
  };
  const stopDragging = () => setDragging(false);
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!onSeek) return;
    const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[event.key];
    if (step !== undefined) {
      event.preventDefault();
      onSeek(clamp(percent + step));
    } else if (event.key === 'Home') {
      event.preventDefault();
      onSeek(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      onSeek(100);
    }
  };

  const shown = state ?? (dragging ? 'dragging' : 'default');
  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={onSeek ? 0 : -1}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      aria-valuetext={valueText}
      aria-readonly={onSeek ? undefined : true}
      className={cx(styles.scrubber, onSeek && styles.interactive, styles[shown], className)}
      style={{ '--scrubber-value': `${percent}%` } as CSSProperties}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onKeyDown={handleKeyDown}
    >
      <span className={styles.track}>
        <span className={styles.fill} />
      </span>
      <MediaScrubberThumb className={styles.handle} />
    </div>
  );
}
