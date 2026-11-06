import { useQuery } from '@tanstack/react-query';
import { Chip } from '@/components/atoms/Chip';
import { catalogsQuery } from '@/features/persona/api';
import { LoadError } from '@/features/shared/LoadError';
import forms from '@/features/shared/forms.module.css';
import { EXCLUDE_WATCHED_LABEL, hasPhrase, RUNTIME_PRESETS, togglePhrase } from './presets';
import styles from './ChatPage.module.css';

export interface PresetPanelProps {
  value: string;
  onChange: (value: string) => void;
}

/** 분류를 고르면 입력창 뒤에 문구만 붙인다. 전송은 사용자가 한다 */
export function PresetPanel({ value, onChange }: PresetPanelProps) {
  const catalogs = useQuery(catalogsQuery);

  const chip = (label: string) => (
    <Chip
      key={label}
      size="s"
      state={hasPhrase(value, label) ? 'selected' : 'default'}
      onClick={() => onChange(togglePhrase(value, label))}
    >
      {label}
    </Chip>
  );

  return (
    <div className={styles.presets} aria-label="분류 선택" role="group">
      {catalogs.isError && <LoadError error={catalogs.error} onRetry={() => void catalogs.refetch()} />}
      {catalogs.data && (
        <section>
          <h2 className={styles.presetTitle} data-label="상황" />
          <div className={forms.chips}>{catalogs.data.situations.map((item) => chip(item.label))}</div>
        </section>
      )}
      {catalogs.data && (
        <section>
          <h2 className={styles.presetTitle} data-label="상태" />
          <div className={forms.chips}>{catalogs.data.moods.map((item) => chip(item.label))}</div>
        </section>
      )}
      <section>
        <h2 className={styles.presetTitle} data-label="러닝타임" />
        <div className={forms.chips}>{RUNTIME_PRESETS.map((item) => chip(item.label))}</div>
      </section>
      <section>
        <h2 className={styles.presetTitle} data-label="제외" />
        <div className={forms.chips}>{chip(EXCLUDE_WATCHED_LABEL)}</div>
      </section>
    </div>
  );
}
