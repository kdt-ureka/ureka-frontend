import { Icon } from '@/components/atoms/Icon';
import { Tag } from '@/components/atoms/Tag';
import styles from './AiPersonaSettingsCard.module.css';

export interface AiPersonaSettingsCardProps {
  rows: Array<{ label: string; tags: string[] }>;
  onReset?: () => void;
}

export function AiPersonaSettingsCard({ rows, onReset }: AiPersonaSettingsCardProps) {
  return (
    <section className={styles.card}>
      <header className={styles.header}>
        <h3 className={styles.title}>AI 페르소나 설정</h3>
        <button type="button" className={styles.reset} onClick={onReset}>
          다시 설정하기
          <Icon name="chevron-right" size="s" />
        </button>
      </header>
      {rows.map((row) => (
        <div key={row.label} className={styles.row}>
          <span className={styles.label}>{row.label}</span>
          <div className={styles.tags}>
            {row.tags.map((tag) => (
              <Tag key={tag}>{tag}</Tag>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
