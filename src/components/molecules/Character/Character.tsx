import { CharacterOrb } from '@/components/atoms/CharacterOrb';
import styles from './Character.module.css';

export interface CharacterProps {
  message: string;
}

/** Figma Images 페이지 Character(7:1235): Character Orb 64 + 말풍선(왼쪽 위 모서리만 radius/xs) */
export function Character({ message }: CharacterProps) {
  return (
    <div className={styles.character}>
      <CharacterOrb image="orb" />
      <p className={styles.bubble}>{message}</p>
    </div>
  );
}
