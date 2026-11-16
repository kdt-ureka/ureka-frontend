import { MascotOrb } from '@/components/atoms/MascotOrb';
import { SpeechBubble } from '@/components/atoms/SpeechBubble';
import { cx } from '@/lib/cx';
import styles from './SearchHelper.module.css';

export interface SearchHelperProps {
  /** 말풍선 문구. 줄바꿈(\n)은 그대로 보인다 */
  message?: string;
  className?: string;
}

/** Figma Search Helper(427:40). 검색 화면 도우미: 말풍선 + 마스코트 오브, 간격 16 (SEARCH-001·002) */
export function SearchHelper({ message = '제목이 기억나지\n않나요?', className }: SearchHelperProps) {
  return (
    <div className={cx(styles.helper, className)}>
      <SpeechBubble text={message} />
      <MascotOrb />
    </div>
  );
}
