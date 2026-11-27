import { useEffect, useId, useRef, useState } from 'react';
import type { Catalogs } from '@/app/api/contract';
import { Chip } from '@/components/atoms/Chip';
import { CheckboxField } from '@/components/molecules/CheckboxField';
import { EXCLUDE_WATCHED_LABEL, hasPhrase, RUNTIME_PRESETS, togglePhrase } from './presets';
import styles from './ChatPage.module.css';

/** Figma REC-001 옵션 줄의 체크박스 문구. 입력창에 붙는 문구(EXCLUDE_WATCHED_LABEL)는 그대로 둔다 */
const EXCLUDE_WATCHED_FIELD = '이미 본 콘텐츠 제외';

export interface PresetPanelProps {
  value: string;
  onChange: (value: string) => void;
  situations: ReadonlyArray<{ label: string; value: string }>;
  moods: Catalogs['moods'];
  canExpand: boolean;
}

/** 분류를 고르면 입력창 뒤에 문구만 붙인다. 전송은 사용자가 한다 */
export function PresetPanel({ value, onChange, situations, moods, canExpand }: PresetPanelProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const [openSituation, setOpenSituation] = useState<string | null>(null);
  const expanded = canExpand && openSituation !== null && hasPhrase(value, openSituation);

  useEffect(() => {
    if (!expanded) return;
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpenSituation(null);
    }
    document.addEventListener('pointerdown', dismissOutside);
    return () => document.removeEventListener('pointerdown', dismissOutside);
  }, [expanded]);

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
    <div
      ref={root}
      className={styles.welcomeChoices}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !expanded) return;
        event.stopPropagation();
        setOpenSituation(null);
        trigger.current?.focus();
      }}
    >
      <div className={styles.chipRow} role="group" aria-label="추천 상황 선택">
        {situations.map((situation) => (
          <Chip
            key={situation.value}
            size="l"
            state={hasPhrase(value, situation.value) ? 'selected' : 'default'}
            aria-expanded={canExpand ? expanded && openSituation === situation.value : undefined}
            aria-controls={expanded && openSituation === situation.value ? id : undefined}
            onClick={(event) => {
              trigger.current = event.currentTarget;
              const selected = hasPhrase(value, situation.value);
              if (!selected || (expanded && openSituation === situation.value)) {
                onChange(togglePhrase(value, situation.value));
              }
              setOpenSituation(expanded && openSituation === situation.value ? null : situation.value);
            }}
          >
            {situation.label}
          </Chip>
        ))}
      </div>
      {expanded && (
        <div id={id} className={styles.presets} aria-label="분류 선택" role="group">
          <section className={styles.presetRow}>
            <h3 className={styles.presetTitle}>상태</h3>
            <div className={styles.presetChips}>{moods.map((item) => chip(item.label))}</div>
          </section>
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
      )}
    </div>
  );
}
