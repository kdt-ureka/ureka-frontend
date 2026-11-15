import { Button } from '@/components/atoms/Button';
import { IconButton } from '@/components/atoms/IconButton';
import { Poster } from '@/components/atoms/Poster';
import styles from './WatchConfirmBanner.module.css';

export interface WatchConfirmBannerProps {
  question: string;
  caption?: string;
  posterSrc?: string;
  confirmLabel?: string;
  denyLabel?: string;
  onConfirm?: () => void;
  onDeny?: () => void;
  onClose?: () => void;
}

/** Figma의 Banner · 시청 확인 (7:3398). 홈 상단 비모달, 답하거나 닫을 때까지 유지 */
export function WatchConfirmBanner({
  question,
  caption,
  posterSrc,
  confirmLabel = '봤어요',
  denyLabel = '안 봤어요',
  onConfirm,
  onDeny,
  onClose,
}: WatchConfirmBannerProps) {
  return (
    <section className={styles.banner} aria-label="시청 확인">
      <Poster src={posterSrc} alt="" className={styles.poster} />
      <div className={styles.text}>
        <strong className={styles.question}>{question}</strong>
        {caption && <span className={styles.caption}>{caption}</span>}
      </div>
      <div className={styles.actions}>
        <Button size="s" variant="tertiary" onClick={onDeny}>
          {denyLabel}
        </Button>
        <Button size="s" onClick={onConfirm}>
          {confirmLabel}
        </Button>
        <IconButton icon="close" label="닫기" size="s" onClick={onClose} />
      </div>
    </section>
  );
}
