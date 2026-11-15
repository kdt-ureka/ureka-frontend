import { cx } from '@/lib/cx';
import styles from './SpeechBubble.module.css';

export interface SpeechBubbleProps {
  /** 줄바꿈(\n)은 그대로 보인다 */
  text: string;
  className?: string;
}

/** Figma Speech Bubble(427:29). 캐릭터 말풍선, 꼬리 아래 · surface/overlay · Body/Medium 가운데 정렬 */
export function SpeechBubble({ text, className }: SpeechBubbleProps) {
  return (
    <div className={cx(styles.speech, className)}>
      <p className={styles.body}>{text}</p>
      <span className={styles.tail} aria-hidden="true" />
    </div>
  );
}
