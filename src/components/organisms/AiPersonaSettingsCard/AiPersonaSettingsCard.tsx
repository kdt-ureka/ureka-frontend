import { useId } from 'react';
import { Icon } from '@/components/atoms/Icon';
import { Tag } from '@/components/atoms/Tag';
import { cx } from '@/lib/cx';
import styles from './AiPersonaSettingsCard.module.css';

export interface AiPersonaSettingsCardProps {
  rows: Array<{ label: string; tags: string[] }>;
  onReset?: () => void;
  layout?: 'card' | 'summary';
}

/** Figma의 AI Persona Settings Card (7:3444). 저장된 취향 요약 + 다시 설정하기 */
export function AiPersonaSettingsCard({ rows, onReset, layout = 'card' }: AiPersonaSettingsCardProps) {
  const titleId = useId();
  const summary = layout === 'summary';
  const reset = (
    <button type="button" className={styles.reset} onClick={onReset}>
      다시 설정하기 {summary ? <Icon name="chevron-right" size="s" /> : <span aria-hidden="true">›</span>}
    </button>
  );

  return (
    <section
      className={cx(styles.card, summary && styles.summary)}
      aria-label={summary ? 'AI 페르소나 설정' : undefined}
      aria-labelledby={summary ? undefined : titleId}
    >
      {!summary && (
        <header className={styles.header}>
          <h3 id={titleId} className={styles.title}>
            AI 페르소나 설정
          </h3>
          {reset}
        </header>
      )}
      <div className={styles.rows}>
        {rows.map((row) => (
          <div key={row.label} className={styles.row}>
            <span className={styles.label}>{row.label}</span>
            <div className={styles.tags}>
              {row.tags.length === 0 && <span className={styles.empty}>선택 안 함</span>}
              {row.tags.map((tag) => (
                <Tag key={tag} className={summary ? undefined : styles.tag}>
                  {tag}
                </Tag>
              ))}
            </div>
          </div>
        ))}
      </div>
      {summary && reset}
    </section>
  );
}
