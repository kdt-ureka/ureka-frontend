import { useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { Chip } from '@/components/atoms/Chip';
import { ottServiceOf } from '@/components/atoms/OttLogo';
import { AccordionHeader } from '@/components/molecules/AccordionHeader';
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

/**
 * Figma REC_SETUP-005 국가 선택(2834:41640 · 5349:24631). 국기 + 이름 타일 2열, 마지막에 ‘국가 상관없어요’.
 * 국가 목록·저장 API가 아직 없어(#117) 시안의 국가를 화면에 고정해 둔다. ‘국가 상관없어요’와 특정 국가는 함께 고를 수 없다
 */
export const SETUP_COUNTRIES = [
  { id: 'country-kr', label: '한국', image: 'korea' },
  { id: 'country-us', label: '미국', image: 'usa' },
  { id: 'country-jp', label: '일본', image: 'japan' },
  { id: 'country-cn', label: '중국', image: 'china' },
  { id: 'country-gb', label: '영국', image: 'uk' },
  { id: 'country-fr', label: '프랑스', image: 'france' },
  { id: 'country-ca', label: '캐나다', image: 'canada' },
  { id: 'country-hk', label: '홍콩', image: 'hongkong' },
] as const;
export const ANY_COUNTRY_ID = 'country-any';
export const OTHER_COUNTRY_ID = 'country-other';

export function CountryPicker({ value, onChange }: Omit<PickerProps, 'catalogs'>) {
  const pickCountry = (id: string) =>
    onChange(
      toggleId(
        value.filter((item) => item !== ANY_COUNTRY_ID),
        id,
      ),
    );
  const pickAny = () => onChange(value.includes(ANY_COUNTRY_ID) ? [] : [ANY_COUNTRY_ID]);
  return (
    <div className={styles.otts}>
      {SETUP_COUNTRIES.map((country) => (
        <OttTile
          key={country.id}
          label={country.label}
          image={`/assets/figma/onboarding/country/${country.image}.webp`}
          layout="horizontal"
          idleBadge
          selected={value.includes(country.id)}
          onClick={() => pickCountry(country.id)}
        />
      ))}
      <OttTile label="국가 상관없어요" layout="horizontal" idleBadge selected={value.includes(ANY_COUNTRY_ID)} onClick={pickAny} />
      <OttTile
        label="기타"
        mark="+"
        layout="horizontal"
        selected={value.includes(OTHER_COUNTRY_ID)}
        onClick={() => pickCountry(OTHER_COUNTRY_ID)}
      />
    </div>
  );
}
