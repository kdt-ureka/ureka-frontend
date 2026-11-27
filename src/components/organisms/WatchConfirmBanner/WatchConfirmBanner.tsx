import { Button } from '@/components/atoms/Button';
import { IconButton } from '@/components/atoms/IconButton';
import { Poster } from '@/components/atoms/Poster';
import styles from './WatchConfirmBanner.module.css';

export interface WatchConfirmBannerProps {
  question: string;
  caption?: string;
  posterSrc?: string;
  confirmLabel?: string;
  /** null이면 거절 버튼을 그리지 않는다(Figma HOME-001 배너는 평가하기·닫기만 있다) */
  denyLabel?: string | null;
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
        {denyLabel !== null && (
          <Button size="s" variant="tertiary" onClick={onDeny}>
            {denyLabel}
          </Button>
        )}
        <Button size="s" onClick={onConfirm}>
          {confirmLabel}
        </Button>
        <IconButton icon="close" label="닫기" size="s" onClick={onClose} />
      </div>
    </section>
  );
}
