import { Chip } from '@/components/atoms/Chip';
import type { IconName } from '@/components/atoms/Icon';
import { CheckboxField } from '@/components/molecules/CheckboxField';
import { cx } from '@/lib/cx';
import { EXCLUDE_WATCHED_LABEL, RUNTIME_PRESETS } from './presets';
import styles from './ChatPage.module.css';

const situationIcons: Partial<Record<string, IconName>> = {
  '밥 먹으면서': 'utensils',
  '자기 전에': 'moon',
  '같이 볼 거': 'users',
};

interface PresetPanelProps {
  id: string;
  selected: string[];
  onToggle: (label: string) => void;
  onReset: () => void;
  situations: readonly string[];
  moods: readonly string[];
  showOptions: boolean;
}

export function PresetPanel({ id, selected, onToggle, onReset, situations, moods, showOptions }: PresetPanelProps) {
  const chip = (label: string, value = label, icon?: IconName) => (
    <Chip key={value} size="s" leadingIcon={icon} state={selected.includes(value) ? 'selected' : 'default'} onClick={() => onToggle(value)}>
      {label}
    </Chip>
  );

  return (
    <div id={id} className={styles.presets} aria-label="분류 선택" role="group">
      <section className={styles.presetRow}>
        <h3 className={styles.presetTitle}>상황</h3>
        <div className={styles.presetChips}>{situations.map((label) => chip(label, label, situationIcons[label]))}</div>
      </section>
      {showOptions && (
        <>
          <section className={styles.presetRow}>
            <h3 className={styles.presetTitle}>상태</h3>
            <div className={styles.presetChips}>{moods.map((label) => chip(label))}</div>
          </section>
          <section className={cx(styles.presetRow, styles.runtimeRow)}>
            <h3 className={styles.presetTitle}>러닝타임</h3>
            <div className={cx(styles.presetChips, styles.runtimeChips)}>{RUNTIME_PRESETS.map(({ label }) => chip(label))}</div>
          </section>
        </>
      )}
      <div className={styles.presetFooter}>
        {showOptions && (
          <CheckboxField
            label="이미 본 콘텐츠 제외"
            checked={selected.includes(EXCLUDE_WATCHED_LABEL)}
            onCheckedChange={() => onToggle(EXCLUDE_WATCHED_LABEL)}
          />
        )}
        <button type="button" className={styles.resetFilters} onClick={onReset} disabled={selected.length === 0}>
          선택 초기화
        </button>
      </div>
    </div>
  );
}
