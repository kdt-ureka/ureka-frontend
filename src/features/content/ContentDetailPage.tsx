import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import type { ContentDetail } from '@/app/api/contract';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { IconButton } from '@/components/atoms/IconButton';
import { OTT_NAMES, OttLogo, ottServiceOf } from '@/components/atoms/OttLogo';
import { VisuallyHidden } from '@/components/atoms/VisuallyHidden';
import { RatingInput } from '@/components/molecules/RatingInput';
import { StateView } from '@/components/molecules/StateView';
import { OttWatchModal } from '@/components/organisms/OttWatchModal';
import { catalogsQuery } from '@/features/persona/api';
import { LoadError } from '@/features/shared/LoadError';
import { Page } from '@/features/shared/Page';
import { isNotFound } from '@/features/shared/errors';
import { contentQuery } from './api';
import { CastDetails, ContentStill, SimilarSection } from './ContentDetailParts';
import { ContentReviewSection } from './ContentReviewSection';
import { isWatchable, useWatchLink } from './watch';
import styles from './ContentDetailPage.module.css';

const names = (people: { name: string }[]) => people.map((person) => person.name).join(', ');

/** Figma CONTENT-001: 1시간 25분 · 2시간 · 28분 */
function runtimeLabel(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours ? `${hours}시간` : null, rest || !hours ? `${rest}분` : null].filter(Boolean).join(' ');
}

/** 관람 등급. 시안의 메타 줄은 ‘12세 이상’, 작품 정보는 ‘12세 이상 관람가’. 모르는 값은 그대로 둔다 */
function certificationLabel(value: string, full: boolean) {
  if (/^all$|^전체/i.test(value)) return full ? '전체 관람가' : '전체';
  if (value === '18' || value === '19') return '청소년 관람불가';
  if (/^\d+$/.test(value)) return full ? `${value}세 이상 관람가` : `${value}세 이상`;
  return value;
}

function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className={styles.infoRow}>
      <dt className={styles.infoLabel}>{label}</dt>
      <dd className={styles.infoValue}>{value}</dd>
    </div>
  );
}

/** 지금 볼 수 있는 시청처의 로고(최대 3개, 같은 서비스는 한 번) */
function watchLogos(content: ContentDetail) {
  const services = content.watchProviders.filter(isWatchable).map((provider) => ottServiceOf(provider.name));
  return [...new Set(services)].filter((service) => Object.prototype.hasOwnProperty.call(OTT_NAMES, service)).slice(0, 3);
}

/** Figma ‘보러 가기’ 버튼 → Modal · OTT 보러 가기. 볼 수 없는 시청처는 버튼 아래에 안내만 한다 */
function WatchActions({ content, extra }: { content: ContentDetail; extra?: ReactNode }) {
  const watch = useWatchLink(content.contentId);
  const [open, setOpen] = useState(false);
  const available = content.watchProviders.filter(isWatchable);
  const unavailable = content.watchProviders.filter((provider) => !isWatchable(provider));

  const select = (ottProviderId: string) => {
    // 새 창은 클릭 안에서 열어야 막히지 않는다. 기록·이동은 useWatchLink가 맡는다
    void watch.open(ottProviderId);
    setOpen(false);
  };

  return (
    <>
      <div className={styles.watchRow}>
        {available.length > 0 && (
          <Button size="l" className={styles.watchButton} loading={watch.pending} onClick={() => setOpen(true)}>
            보러 가기
          </Button>
        )}
        {extra}
      </div>
      {content.watchProviders.length === 0 && <p className={styles.watchHint}>시청처 정보가 없어요.</p>}
      {unavailable.length > 0 && (
        <ul className={styles.unavailable}>
          {unavailable.map((provider) => (
            <li key={provider.ottProviderId}>
              <OttLogo service={ottServiceOf(provider.name)} size="s" decorative />
              <span>{provider.name}</span>
              <span className={styles.watchHint}>지금은 이용할 수 없어요</span>
            </li>
          ))}
        </ul>
      )}
      <OttWatchModal
        open={open}
        busy={watch.pending}
        options={available.map((provider) => ({
          id: provider.ottProviderId,
          service: ottServiceOf(provider.name),
          name: provider.name,
        }))}
        onSelect={select}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

/** 별점 입력 UI의 기존 시연 동작을 유지한다. */
function RatingControl({ title }: { title: string }) {
  const [rating, setRating] = useState(0);
  return <RatingInput value={rating} label={`${title} 별점`} allowHalf onChange={setRating} />;
}

/**
 * Figma CONTENT-001 Buttons(2579:36735)의 찜하기·공유 56×56 버튼. 찜 API가 없어 시연 화면이며 저장하지 않는다.
 * 공유는 동작이 정해지지 않아 버튼만 둔다(#94 리뷰)
 */
function ActionIcons() {
  const [wished, setWished] = useState(false);
  return (
    <div className={styles.actionIcons}>
      <IconButton
        icon="heart"
        label="찜하기"
        size="l"
        aria-pressed={wished}
        className={styles.actionIcon}
        onClick={() => setWished((value) => !value)}
      />
      <IconButton icon="share" label="공유" size="l" className={styles.actionIcon} />
    </div>
  );
}

/** Figma CONTENT-001: 가운데 영상, 작품 소개 및 시청 액션 */
export function ContentDetailPage() {
  const { contentId = '' } = useParams();
  const navigate = useNavigate();
  const { key } = useLocation();
  const content = useQuery(contentQuery(contentId));
  const catalogs = useQuery(catalogsQuery);

  if (content.isPending) return <StateView kind="loading" />;
  if (content.isError) {
    if (isNotFound(content.error))
      return <StateView kind="empty" title="작품을 찾을 수 없어요" actionLabel="검색으로" onAction={() => navigate('/search')} />;
    return <LoadError error={content.error} onRetry={() => void content.refetch()} />;
  }

  const { title, originalTitle, releaseYear, runtimeMinutes, description, genreIds, cast, directors, certification } = content.data;
  const { tagline, creators = [], situations = [], voteAverage, voteCount, numberOfSeasons, numberOfEpisodes } = content.data;
  // 서버가 준 장르 이름이 화면 선택지보다 넓다. 없으면 선택지 이름으로 대신한다
  const optionGenres = genreIds.flatMap((id) => catalogs.data?.genres.find((genre) => genre.id === id)?.label ?? []);
  const genres = content.data.genreNames?.length ? content.data.genreNames : optionGenres;
  const seasons = [numberOfSeasons ? `시즌 ${numberOfSeasons}개` : null, numberOfEpisodes ? `${numberOfEpisodes}부작` : null]
    .filter(Boolean)
    .join(' · ');
  // Figma CONTENT-001: 2001 · 멜로·로맨스, 코미디 · 12세 이상 · 1시간 25분
  const meta = [
    releaseYear,
    genres.slice(0, 3).join(', ') || '콘텐츠',
    certification ? certificationLabel(certification, false) : null,
    runtimeMinutes !== null ? runtimeLabel(runtimeMinutes) : null,
    numberOfSeasons ? `시즌 ${numberOfSeasons}개` : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const logos = watchLogos(content.data);

  return (
    <Page title="작품 상세" description={originalTitle ?? undefined} className={styles.detailPage}>
      <article className={styles.detailMain} key={contentId}>
        <button type="button" className={styles.back} onClick={() => (key === 'default' ? navigate('/search') : navigate(-1))}>
          <Icon name="chevron-left" size="m" />
          돌아가기
        </button>
        <ContentStill content={content.data} />
        <div className={styles.intro}>
          <header className={styles.heading}>
            <div className={styles.titleRow}>
              <h1 className={styles.title}>{title}</h1>
              {voteAverage != null && voteCount != null && voteCount > 0 && (
                <span className={styles.score} aria-label={`TMDB 평점 ${(voteAverage / 2).toFixed(1)} / 5`}>
                  <Icon name="star" size="m" />
                  {(voteAverage / 2).toFixed(1)}
                </span>
              )}
            </div>
            <p className={styles.meta}>{meta}</p>
            {/* PD 리뷰(#118, Figma 5345:25809): 시청처 로고는 보러 가기 버튼이 아니라 메타 아래 한 줄(32px, 간격 없음) */}
            {logos.length > 0 && (
              <p className={styles.watchLogos}>
                <VisuallyHidden>{`시청 가능: ${logos.map((service) => OTT_NAMES[service]).join(', ')}`}</VisuallyHidden>
                {logos.map((service) => (
                  <OttLogo key={service} service={service} size="m" decorative />
                ))}
              </p>
            )}
            {tagline && <p className={styles.tagline}>{tagline}</p>}
          </header>
          <div className={styles.actions} aria-label="작품 액션" role="group">
            <RatingControl title={title} />
            <WatchActions content={content.data} extra={<ActionIcons />} />
          </div>
        </div>
        <section className={`${styles.section} ${styles.information}`} aria-labelledby="info-title">
          <h2 id="info-title" className={styles.sectionTitle}>
            작품 정보
          </h2>
          <dl className={styles.info}>
            {directors.length > 0 && <InfoRow label="연출" value={names(directors)} />}
            {cast.length > 0 && <InfoRow label="출연" value={<CastDetails cast={cast} />} />}
            {creators.length > 0 && <InfoRow label="제작" value={names(creators)} />}
            {genres.length > 0 && <InfoRow label="장르" value={genres.join(', ')} />}
            {/* Figma CONTENT-001 작품 정보: 연출 · 출연 · 장르 · 이럴 때 좋아요 · 공개 · 관람 등급. 시리즈는 제작·구성을 더한다 */}
            {situations.length > 0 && <InfoRow label="이럴 때 좋아요" value={situations.slice(0, 3).join(' · ')} />}
            {/* 공개일은 API가 연도만 준다(시안은 2001년 07월 26일) */}
            {releaseYear !== null && <InfoRow label="공개" value={`${releaseYear}년`} />}
            {seasons && <InfoRow label="구성" value={seasons} />}
            {certification && <InfoRow label="관람 등급" value={certificationLabel(certification, true)} />}
          </dl>
        </section>
        {description && (
          <section className={styles.plot} aria-labelledby="plot-title">
            <h2 id="plot-title" className={styles.plotTitle}>
              줄거리
            </h2>
            <p className={styles.plotText}>{description}</p>
          </section>
        )}
        <ContentReviewSection contentId={contentId} />
        <SimilarSection contentId={contentId} />
      </article>
    </Page>
  );
}
