import { cx } from '@/lib/cx';
import styles from './CharacterOrb.module.css';

export function CharacterOrb({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cx(styles.orb, className)}>
      <img src="/assets/figma/onboarding/character.webp" alt="" />
    </span>
  );
}
