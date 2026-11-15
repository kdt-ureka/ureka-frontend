import { useQuery } from '@tanstack/react-query';
import { Chip } from '@/components/atoms/Chip';
import { CheckboxField } from '@/components/molecules/CheckboxField';
import { catalogsQuery } from '@/features/persona/api';
import { LoadError } from '@/features/shared/LoadError';
import { EXCLUDE_WATCHED_LABEL, hasPhrase, RUNTIME_PRESETS, togglePhrase } from './presets';
import styles from './ChatPage.module.css';

/** Figma REC-001 옵션 줄의 체크박스 문구. 입력창에 붙는 문구(EXCLUDE_WATCHED_LABEL)는 그대로 둔다 */
const EXCLUDE_WATCHED_FIELD = '이미 본 콘텐츠 제외';

export interface PresetPanelProps {
  value: string;
  onChange: (value: string) => void;
  /** 위쪽 상황 칩(시스템 페르소나 첫 화면)이 없을 때만 패널에서 상황을 고른다 */
  showSituations?: boolean;
}

/** 분류를 고르면 입력창 뒤에 문구만 붙인다. 전송은 사용자가 한다 */
export function PresetPanel({ value, onChange, showSituations = true }: PresetPanelProps) {
  const catalogs = useQuery(catalogsQuery);

  const chip = (label: string) => (
    <Chip
      key={label}
      size="m"
      state={hasPhrase(value, label) ? 'selected' : 'default'}
      onClick={() => onChange(togglePhrase(value, label))}
    >
      {label}
    </Chip>
  );

  return (
    <div className={styles.presets} aria-label="분류 선택" role="group">
      {catalogs.isError && <LoadError error={catalogs.error} onRetry={() => void catalogs.refetch()} />}
      {showSituations && catalogs.data && (
        <section className={styles.presetRow}>
          <h3 className={styles.presetTitle}>상황</h3>
          <div className={styles.presetChips}>{catalogs.data.situations.map((item) => chip(item.label))}</div>
        </section>
      )}
      {catalogs.data && (
        <section className={styles.presetRow}>
          <h3 className={styles.presetTitle}>상태</h3>
          <div className={styles.presetChips}>{catalogs.data.moods.map((item) => chip(item.label))}</div>
        </section>
      )}
      <section className={styles.presetRow}>
        <h3 className={styles.presetTitle}>러닝타임</h3>
        <div className={styles.presetChips}>{RUNTIME_PRESETS.map((item) => chip(item.label))}</div>
      </section>
      <section className={styles.presetRow}>
        <h3 className={styles.presetTitle}>옵션</h3>
        <CheckboxField
          label={EXCLUDE_WATCHED_FIELD}
          checked={hasPhrase(value, EXCLUDE_WATCHED_LABEL)}
          onCheckedChange={() => onChange(togglePhrase(value, EXCLUDE_WATCHED_LABEL))}
        />
      </section>
    </div>
  );
}
