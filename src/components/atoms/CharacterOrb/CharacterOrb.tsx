import { cx } from '@/lib/cx';
import styles from './CharacterOrb.module.css';

const IMAGES = {
  /** Figma Images 페이지 Character Orb(7:1233): 원형 오브 64 */
  orb: '/assets/figma/character/orb.webp',
  /** 기존 화면(추천 대화 첫 화면)에서 쓰던 노트북 든 캐릭터 */
  character: '/assets/figma/onboarding/character.webp',
  /** Figma REC-001 최종안(6650:21813) 추천 대화 답변 캐릭터 64 × 82 */
  chat: '/assets/figma/chat/character.webp',
  /** PD 리뷰(#132 12/13): 추천이 나오기 전 재생하는 캐릭터 모션(ureka_tablet_v3 · 2970ms 반복)을 2배 크기로 줄였다 */
  thinking: '/assets/figma/chat/thinking.webp',
} as const;

export interface CharacterOrbProps {
  /** 기본값은 기존 화면 호환을 위해 'character'. Figma Character Orb는 'orb' */
  image?: keyof typeof IMAGES;
  className?: string;
}

export function CharacterOrb({ image = 'character', className }: CharacterOrbProps) {
  return (
    <span aria-hidden="true" className={cx(styles.orb, className)}>
      <img src={IMAGES[image]} alt="" />
    </span>
  );
}
