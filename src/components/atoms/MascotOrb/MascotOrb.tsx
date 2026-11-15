import { cx } from '@/lib/cx';
import styles from './MascotOrb.module.css';

export const MASCOT_IMAGE = '/assets/figma/character/mascot.webp';

/**
 * Figma Mascot Orb(427:33). 검색 도우미 캐릭터 오브 194×184.
 * Figma는 셰이더 채우기 + 유리 효과라 코드로 그대로 옮길 수 없어, 어두운 유리 원 + 은은한 빛을 CSS로 비슷하게 그리고
 * 마스코트 이미지(좌우 반전)를 겹친다.
 */
export function MascotOrb({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cx(styles.orb, className)}>
      <img className={styles.glow} src={MASCOT_IMAGE} alt="" />
      <span className={styles.glass} />
      <img className={styles.mascot} src={MASCOT_IMAGE} alt="" />
    </span>
  );
}
