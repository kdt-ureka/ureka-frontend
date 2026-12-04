import { useEffect, useId, useRef, useState } from 'react';
import type { Catalogs } from '@/app/api/contract';
import { Chip } from '@/components/atoms/Chip';
import { Icon } from '@/components/atoms/Icon';
import { Tooltip } from '@/components/atoms/Tooltip';
import { cx } from '@/lib/cx';
import { PresetPanel } from './PresetPanel';
import styles from './ChatPage.module.css';

interface ChatPromptProps {
  firstScreen: boolean;
  value: string;
  onChange: (value: string) => void;
  selected: string[];
  onToggle: (label: string) => void;
  onReset: () => void;
  situations: ReadonlyArray<{ label: string; value: string }>;
  moods: Catalogs['moods'];
  showOptions: boolean;
  disabled: boolean;
  sending: boolean;
  error?: string;
  onSubmit: () => boolean;
  onFilterOpenChange?: (open: boolean) => void;
}

export function ChatPrompt({
  firstScreen,
  value,
  onChange,
  selected,
  onToggle,
  onReset,
  situations,
  moods,
  showOptions,
  disabled,
  sending,
  error,
  onSubmit,
  onFilterOpenChange,
}: ChatPromptProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const open = filtersOpen && !disabled;
  const showHelp = firstScreen && !open && !disabled && selected.length === 0;
  const changeOpen = (next: boolean) => {
    setFiltersOpen(next);
    onFilterOpenChange?.(next);
  };

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) {
        setFiltersOpen(false);
        onFilterOpenChange?.(false);
      }
    }
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open, onFilterOpenChange]);

  const filter = (
    <div className={styles.filterControl}>
      <button
        ref={trigger}
        type="button"
        className={styles.filterButton}
        aria-label="필터"
        aria-expanded={open}
        aria-controls={open ? id + '-filters' : undefined}
        aria-describedby={showHelp ? id + '-help' : undefined}
        disabled={disabled}
        onClick={() => changeOpen(!open)}
      >
        <Icon name="sliders" size={firstScreen ? 'm' : 's'} />
        {firstScreen && '필터'}
      </button>
      {showHelp && <Tooltip id={id + '-help'} label="더 정교하게 추천 받아보세요" placement="bottom" className={styles.filterHelp} />}
    </div>
  );
  const send = (
    <button
      type="submit"
      className={styles.send}
      aria-label="보내기"
      disabled={disabled || sending || (!value.trim() && selected.length === 0)}
    >
      <Icon name="arrow-up" size="m" />
    </button>
  );

  return (
    <div
      ref={root}
      className={cx(styles.prompt, !firstScreen && styles.followupPrompt)}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation();
          changeOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <form
        className={styles.promptForm}
        onSubmit={(event) => {
          event.preventDefault();
          if (!disabled && !sending && (value.trim() || selected.length) && onSubmit()) changeOpen(false);
        }}
      >
        {!firstScreen && filter}
        <div className={styles.promptField}>
          {firstScreen
            ? selected.map((label) => (
                <Chip
                  key={label}
                  size="s"
                  className={styles.selectedFilter}
                  aria-label={label + ' 필터 제거'}
                  disabled={disabled}
                  onClick={() => {
                    onToggle(label);
                    input.current?.focus();
                  }}
                >
                  {label}
                </Chip>
              ))
            : selected.length > 0 && <span className={styles.filterText}>{selected.join(' · ')}</span>}
          <input
            ref={input}
            aria-label="메시지"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? id + '-error' : undefined}
            placeholder={selected.length > 0 ? '추가 입력' : firstScreen ? '어떤 콘텐츠를 원하시나요?' : '예) 퇴근하고 머리 안 쓰고 볼 거'}
            value={value}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault();
            }}
          />
        </div>
        <div className={styles.promptActions}>
          {firstScreen ? (
            <>
              {filter}
              <div className={styles.promptButtons}>
                <button type="button" className={styles.voice} aria-label="음성 입력 준비 중" disabled />
                {send}
              </div>
            </>
          ) : (
            send
          )}
        </div>
      </form>
      {error && (
        <p id={id + '-error'} className={styles.inputError} role="alert">
          {error}
        </p>
      )}
      {open && (
        <PresetPanel
          id={id + '-filters'}
          resetLabel={firstScreen ? '선택 초기화' : '초기화'}
          selected={selected}
          onToggle={onToggle}
          onReset={onReset}
          situations={situations}
          moods={moods}
          showOptions={showOptions}
        />
      )}
    </div>
  );
}
