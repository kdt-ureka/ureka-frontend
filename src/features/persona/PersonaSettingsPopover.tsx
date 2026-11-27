import { useQuery } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import type { Preferences } from '@/app/api/contract';
import { Icon } from '@/components/atoms/Icon';
import { StateView } from '@/components/molecules/StateView';
import { AiPersonaSettingsCard } from '@/components/organisms/AiPersonaSettingsCard';
import { LoadError } from '@/features/shared/LoadError';
import { cx } from '@/lib/cx';
import { catalogsQuery } from './api';
import styles from './PersonaSettingsPopover.module.css';

function SettingsSummary({ preferences, onManage }: { preferences: Preferences; onManage: () => void }) {
  const catalogs = useQuery(catalogsQuery);
  if (catalogs.isError) return <LoadError error={catalogs.error} onRetry={() => void catalogs.refetch()} />;
  if (!catalogs.data) return <StateView kind="loading" />;

  const { otts, genres, contentTypes, eras } = catalogs.data;
  const selectedOtts = otts.filter((ott) => preferences.ottProviderIds.includes(ott.ottProviderId)).map((ott) => ott.label);
  const selectedGenres = genres.filter((genre) => preferences.genreIds.includes(genre.id));
  const selectedEras = eras.filter((era) => preferences.eraIds.includes(era.id)).map((era) => era.label);
  const rows = [
    { label: '구독 중인 OTT', tags: selectedOtts.length ? selectedOtts : ['선택 안 함'] },
    ...contentTypes
      .map((type) => ({
        label: type.name,
        tags: selectedGenres.filter((genre) => genre.contentTypeId === type.contentTypeId).map((genre) => genre.label),
      }))
      .filter(({ tags }) => tags.length > 0),
    { label: '시기', tags: selectedEras.length ? selectedEras : ['상관없어요'] },
  ];
  return <AiPersonaSettingsCard rows={rows} onReset={onManage} />;
}

export function PersonaSettingsPopover({
  preferences,
  onManage,
  compact,
}: {
  preferences: Preferences;
  onManage: () => void;
  compact: boolean;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [mode, setMode] = useState<'hover' | 'pinned' | null>(null);
  const [top, setTop] = useState(0);
  const open = mode !== null;

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  useEffect(() => {
    if (!open) return;
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setMode(null);
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setMode(null);
      if (document.activeElement && root.current?.contains(document.activeElement)) trigger.current?.focus();
    }
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', dismissOnEscape);
    };
  }, [open]);

  const positionPanel = () => {
    setTop(Math.min(trigger.current?.getBoundingClientRect().top ?? 0, window.innerHeight / 2));
  };

  return (
    <div
      ref={root}
      className={cx(styles.popover, compact && styles.compact)}
      data-persona-settings-open={open || undefined}
      onPointerEnter={(event) => {
        clearTimeout(closeTimer.current);
        if (event.pointerType !== 'mouse' || open) return;
        positionPanel();
        setMode('hover');
      }}
      onPointerLeave={() => {
        if (mode === 'hover') closeTimer.current = setTimeout(() => setMode(null), 180);
      }}
      onBlur={(event) => {
        if (mode === 'pinned' && !event.currentTarget.contains(event.relatedTarget)) setMode(null);
      }}
    >
      <button
        ref={trigger}
        type="button"
        className={styles.trigger}
        aria-label="AI 페르소나 설정 보기"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => {
          clearTimeout(closeTimer.current);
          positionPanel();
          setMode(mode === 'pinned' ? null : 'pinned');
        }}
      >
        <Icon name="more" size="l" />
      </button>
      {open && (
        <div id={id} className={styles.panel} style={{ '--settings-top': `${top}px` } as CSSProperties}>
          <SettingsSummary
            preferences={preferences}
            onManage={() => {
              setMode(null);
              onManage();
            }}
          />
        </div>
      )}
    </div>
  );
}
