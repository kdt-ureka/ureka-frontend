import { useId } from 'react';
import { Tag } from '@/components/atoms/Tag';
import styles from './AiPersonaSettingsCard.module.css';

export interface AiPersonaSettingsCardProps {
  rows: Array<{ label: string; tags: string[] }>;
  onReset?: () => void;
}

/** Figma의 AI Persona Settings Card (7:3444). 저장된 취향 요약 + 다시 설정하기 */
export function AiPersonaSettingsCard({ rows, onReset }: AiPersonaSettingsCardProps) {
  const titleId = useId();
  return (
    <section className={styles.card} aria-labelledby={titleId}>
      <header className={styles.header}>
        <h3 id={titleId} className={styles.title}>
          AI 페르소나 설정
        </h3>
        <button type="button" className={styles.reset} onClick={onReset}>
          다시 설정하기 <span aria-hidden="true">›</span>
        </button>
      </header>
      {rows.map((row) => (
        <div key={row.label} className={styles.row}>
          <span className={styles.label}>{row.label}</span>
          <div className={styles.tags}>
            {row.tags.map((tag) => (
              <Tag key={tag} className={styles.tag}>
                {tag}
              </Tag>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
