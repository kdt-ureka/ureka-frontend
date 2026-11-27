import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Chip } from '@/components/atoms/Chip';
import { ottServiceOf } from '@/components/atoms/OttLogo';
import { AccordionHeader } from '@/components/molecules/AccordionHeader';
import { DecadeCard } from '@/components/molecules/DecadeCard';
import { OttTile } from '@/components/molecules/OttTile';
import type { Catalogs } from '@/app/api/contract';
import { cx } from '@/lib/cx';
import { toggleId } from './setupStore';
import styles from './PreferencePickers.module.css';

export interface PickerProps {
  catalogs: Catalogs;
  value: string[];
  onChange: (value: string[]) => void;
}

export interface GenrePickerProps extends PickerProps {
  initialExpandedId?: string;
  /** 장르 개수 안내. 커스텀 페르소나의 최소 3개 규칙이 기본이다 */
  rule?: string | null;
  allowSelectAll?: boolean;
}

export const firstAvailableType = (catalogs: Catalogs) => catalogs.contentTypes.find((type) => type.available)?.contentTypeId;

const SETUP_OTT_ORDER = ['넷플릭스', '티빙', '쿠팡플레이', '디즈니+', '웨이브', '왓챠', '라프텔'];

function setupOttPosition(label: string) {
  const index = SETUP_OTT_ORDER.indexOf(label);
  return index === -1 ? SETUP_OTT_ORDER.length : index;
}

interface OttPickerProps extends PickerProps {
  noOtt?: { selected: boolean; onClick: () => void };
}

export function OttPicker({ catalogs, value, onChange, noOtt }: OttPickerProps) {
  const otts = noOtt
    ? catalogs.otts.filter(({ label }) => label !== '기타').sort((a, b) => setupOttPosition(a.label) - setupOttPosition(b.label))
    : catalogs.otts;
  return (
    <div className={styles.otts}>
      {otts.map((ott) => (
        <OttTile
          key={ott.ottProviderId}
          service={ottServiceOf(ott.label)}
          layout="horizontal"
          selected={value.includes(ott.ottProviderId)}
          onClick={() => onChange(toggleId(value, ott.ottProviderId))}
        />
      ))}
      {noOtt && <OttTile label="이용중인 OTT가 없어요" layout="horizontal" selected={noOtt.selected} onClick={noOtt.onClick} />}
    </div>
  );
}

export function GenrePicker({
  catalogs,
  value,
  onChange,
  initialExpandedId,
  rule = '장르는 모두 합쳐 3개 이상 골라주세요. 한 번에 하나의 목록만 펼쳐져요.',
  allowSelectAll = false,
}: GenrePickerProps) {
  const [expandedId, setExpandedId] = useState<string | undefined>(() => {
    if (initialExpandedId) return initialExpandedId;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 640px)').matches) {
      return firstAvailableType(catalogs);
    }
    return undefined;
  });
  const availableGenreIds = allowSelectAll
    ? catalogs.contentTypes
        .filter((type) => type.available)
        .flatMap((type) => catalogs.genres.filter((genre) => genre.contentTypeId === type.contentTypeId).map((genre) => genre.id))
    : [];
  const allSelected = availableGenreIds.length > 0 && availableGenreIds.every((id) => value.includes(id));
  return (
    <div className={styles.genrePicker}>
      {catalogs.contentTypes.map((type) => {
        const genres = catalogs.genres.filter((genre) => genre.contentTypeId === type.contentTypeId);
        const count = genres.filter((genre) => value.includes(genre.id)).length;
        const expanded = type.available && expandedId === type.contentTypeId;
        return (
          <section key={type.contentTypeId} className={cx(styles.genreSection, expanded && styles.genreSectionOpen)}>
            <AccordionHeader
              title={type.name}
              count={type.available ? (count > 0 || expanded ? `${count}개 선택` : undefined) : '준비 중'}
              expanded={expanded}
              disabled={!type.available}
              onToggle={() => setExpandedId((current) => (current === type.contentTypeId ? undefined : type.contentTypeId))}
            />
            {expanded && (
              <div className={styles.genrePanel}>
                <p className={styles.genreHint}>세부 장르 · 선택하지 않으면 장르 전체 반영</p>
                <div className={styles.chips}>
                  {genres.map((genre) => (
                    <Chip
                      key={genre.id}
                      size="l"
                      state={value.includes(genre.id) ? 'selected' : 'default'}
                      onClick={() => onChange(toggleId(value, genre.id))}
                    >
                      {genre.label}
                    </Chip>
                  ))}
                </div>
              </div>
            )}
          </section>
        );
      })}
      {rule && <p className={styles.genreRule}>{rule}</p>}
      {allowSelectAll && (
        <Button
          size="m"
          variant={allSelected ? 'secondary' : 'tertiary'}
          aria-pressed={allSelected}
          disabled={availableGenreIds.length === 0}
          className={styles.selectAllGenres}
          onClick={() => onChange(allSelected ? [] : availableGenreIds)}
        >
          다 좋아해요
        </Button>
      )}
    </div>
  );
}

export function EraPicker({ catalogs, value, onChange }: PickerProps) {
  const posters: Array<[string, string]> = [
    ['/assets/figma/onboarding/era-2020-a.webp', '/assets/figma/onboarding/era-2020-b.webp'],
    ['/assets/figma/onboarding/era-2010-a.webp', '/assets/figma/onboarding/era-2010-b.webp'],
    ['/assets/figma/onboarding/era-2000-a.webp', '/assets/figma/onboarding/era-2000-b.webp'],
    ['/assets/figma/onboarding/era-1990-a.webp', '/assets/figma/onboarding/era-1990-b.webp'],
  ];
  const examples = ['예) 오징어 게임, 더 글로리', '예) 기생충, 인터스텔라', '예) 올드보이, 다크 나이트', '예) 타이타닉, 쇼생크 탈출'];
  const anyEra = catalogs.eras.find((era) => !era.label.includes('년대'));
  // '상관없어요'와 특정 시대는 함께 고를 수 없다. 특정 시대끼리는 여러 개 고를 수 있다
  const pickDecade = (id: string) => onChange(toggleId(anyEra ? value.filter((item) => item !== anyEra.id) : value, id));
  const pickAny = (id: string) => onChange(value.includes(id) ? [] : [id]);
  return (
    <div className={styles.eras}>
      <div className={styles.decades}>
        {catalogs.eras
          .filter((era) => era.label.includes('년대'))
          .map((era, index) => (
            <DecadeCard
              key={era.id}
              title={era.label}
              examples={examples[index] ?? ''}
              posters={posters[index]}
              selected={value.includes(era.id)}
              onClick={() => pickDecade(era.id)}
            />
          ))}
      </div>
      {anyEra && (
        <Chip size="l" state={value.includes(anyEra.id) ? 'selected' : 'default'} onClick={() => pickAny(anyEra.id)}>
          {anyEra.label}
        </Chip>
      )}
    </div>
  );
}
