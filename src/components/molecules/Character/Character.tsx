import { CharacterOrb } from '@/components/atoms/CharacterOrb';
import styles from './Character.module.css';

export interface CharacterProps {
  message: string;
}

export function Character({ message }: CharacterProps) {
  return (
    <div className={styles.character}>
      <CharacterOrb />
      <p className={styles.bubble}>{message}</p>
    </div>
  );
}
