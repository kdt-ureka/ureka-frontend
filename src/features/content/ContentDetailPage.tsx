import { useQuery } from '@tanstack/react-query';
import { Suspense, useState, type ReactNode } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { rate, toggleWish, toWork, useActivity } from '@/app/activity';
import type { ContentDetail } from '@/app/api/contract';
import { ContentPreviewSections } from '@/app/previewFeatures';
import { returnState } from '@/app/returnPath';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { IconButton } from '@/components/atoms/IconButton';
import { OttLogo, ottServiceOf } from '@/components/atoms/OttLogo';
import { RatingInput } from '@/components/molecules/RatingInput';
import { StateView } from '@/components/molecules/StateView';
import { OttWatchModal } from '@/components/organisms/OttWatchModal';
import { catalogsQuery } from '@/features/persona/api';
import { LoadError } from '@/features/shared/LoadError';
import { Page } from '@/features/shared/Page';
import { isNotFound } from '@/features/shared/errors';
import { contentQuery } from './api';
import { CastSection, ContentStill, SimilarSection } from './ContentDetailParts';
import { isWatchable, useWatchLink } from './watch';
import styles from './ContentDetailPage.module.css';

const names = (people: { name: string }[]) => people.map((person) => person.name).join(', ');

const regionNames = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['ko'], { type: 'region' }) : null;
/** 국가 코드를 한국어 나라 이름으로 바꾼다. 모르는 코드는 그대로 둔다 */
function countryName(code: string) {
  try {
    return regionNames?.of(code) ?? code;
  } catch {
    return code;
  }
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.infoRow}>
      <dt className={styles.infoLabel}>{label}</dt>
      <dd className={styles.infoValue}>{value}</dd>
    </div>
  );
}

/** 제목 아래 시청처 아이콘. 볼 수 있는 곳은 누르면 고르는 창 없이 그 시청처로 바로 간다 */
function WatchLogos({ content }: { content: ContentDetail }) {
  const { contentId, watchProviders: providers } = content;
  const watch = useWatchLink(contentId, toWork(content));
  return (
    <span className={styles.logos}>
      {providers.map((provider) =>
        isWatchable(provider) ? (
          <button
            key={provider.ottProviderId}
            type="button"
            className={styles.logoButton}
            aria-label={`${provider.name} 바로 보기`}
            title={`${provider.name}에서 보기`}
            disabled={watch.pending}
            onClick={() => void watch.open(provider.ottProviderId)}
          >
            <OttLogo service={ottServiceOf(provider.name)} size="m" decorative />
          </button>
        ) : (
          <OttLogo key={provider.ottProviderId} service={ottServiceOf(provider.name)} size="m" className={styles.logoOff} />
        ),
      )}
    </span>
  );
}

/** Figma ‘보러 가기’ 버튼 → Modal · OTT 보러 가기. 볼 수 없는 시청처는 버튼 아래에 안내만 한다 */
function WatchActions({ content, extra }: { content: ContentDetail; extra?: ReactNode }) {
  const watch = useWatchLink(content.contentId, toWork(content));
  const [open, setOpen] = useState(false);
  if (content.watchProviders.length === 0)
    return (
      <>
        <p className={styles.watchHint}>시청처 정보가 없어요.</p>
        {extra}
      </>
    );
  const available = content.watchProviders.filter(isWatchable);
  const unavailable = content.watchProviders.filter((provider) => !isWatchable(provider));

  const select = (ottProviderId: string) => {
    // 새 창은 클릭 안에서 열어야 막히지 않는다. 기록·이동은 useWatchLink가 맡는다
    void watch.open(ottProviderId);
    setOpen(false);
  };

  return (
    <>
      {/* Figma CONTENT-001 Buttons(2579:36735): 보러 가기 + 찜하기 */}
      <div className={styles.watchRow}>
        {available.length > 0 && (
          <Button size="l" fullWidth loading={watch.pending} onClick={() => setOpen(true)}>
            보러 가기
          </Button>
        )}
        {extra}
      </div>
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

/**
 * Figma CONTENT-001 오른쪽 ‘이 작품 보셨나요?’. 평가 API가 없어 이 브라우저에 저장하고 평가 탭(완료)에 모은다.
 * 평가는 회원만 남긴다(CONTENT-002). 같은 별을 다시 누르면 지운다
 */
function RatingCard({ content }: { content: ContentDetail }) {
  const navigate = useNavigate();
  const status = useSessionStatus();
  const saved = useActivity((state) => state.ratings[content.contentId]);
  const change = (value: number) => {
    // 평가는 로그인 사용자만 남긴다(CONTENT-002)
    if (status !== 'member') {
      void navigate('/login', { state: returnState(`/contents/${content.contentId}`) });
      return;
    }
    rate(toWork(content), value, saved?.review ?? '');
  };
  return (
    <div className={styles.ratingCard}>
      <p className={styles.ratingTitle}>이 작품 보셨나요?</p>
      <RatingInput value={saved?.rating ?? 0} label={`${content.title} 별점`} allowHalf onChange={change} />
    </div>
  );
}

/** Figma CONTENT-001 찜하기(2579:36737) 하트 버튼. 찜 API가 없어 이 브라우저에 저장하고 마이페이지 ‘찜한 작품’에 모은다 */
function WishButton({ content }: { content: ContentDetail }) {
  const status = useSessionStatus();
  const wished = useActivity((state) => Boolean(state.wishes[content.contentId]));
  if (status !== 'member') return null;
  return (
    <IconButton
      icon="heart"
      label="찜하기"
      variant="secondary"
      size="l"
      aria-pressed={wished}
      className={wished ? `${styles.wish} ${styles.wished}` : styles.wish}
      onClick={() => toggleWish(toWork(content))}
    />
  );
}

/** Figma CONTENT-001 · 기본. 가운데 본문 카드 + 오른쪽 평가·보러 가기 */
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

  const { title, originalTitle, releaseYear, runtimeMinutes, description, genreIds, cast, directors, certification, watchProviders } =
    content.data;
  const { tagline, creators = [], countryCodes = [], voteAverage, voteCount, numberOfSeasons, numberOfEpisodes } = content.data;
  // 서버가 준 장르 이름이 화면 선택지보다 넓다. 없으면 선택지 이름으로 대신한다
  const optionGenres = genreIds.flatMap((id) => catalogs.data?.genres.find((genre) => genre.id === id)?.label ?? []);
  const genres = content.data.genreNames?.length ? content.data.genreNames : optionGenres;
  const seasons = [numberOfSeasons ? `시즌 ${numberOfSeasons}개` : null, numberOfEpisodes ? `${numberOfEpisodes}부작` : null]
    .filter(Boolean)
    .join(' · ');
  const meta = [
    releaseYear,
    genres.slice(0, 3).join(' · ') || '콘텐츠',
    runtimeMinutes !== null ? `${runtimeMinutes}분` : null,
    numberOfSeasons ? `시즌 ${numberOfSeasons}개` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Page title="작품 상세" description={originalTitle ?? undefined} className={styles.detailPage}>
      <div className={styles.detailLayout}>
        <article className={styles.detailMain}>
          <button type="button" className={styles.back} onClick={() => (key === 'default' ? navigate('/search') : navigate(-1))}>
            <Icon name="chevron-left" size="m" />
            추천 결과로 돌아가기
          </button>
          <ContentStill key={contentId} content={content.data} />
          <header className={styles.heading}>
            <p className={styles.meta}>{meta}</p>
            <h1 className={styles.title}>{title}</h1>
            {tagline && <p className={styles.tagline}>{tagline}</p>}
            {watchProviders.length > 0 && <WatchLogos content={content.data} />}
          </header>
          {description && (
            <section className={styles.plot} aria-labelledby="plot-title">
              <h2 id="plot-title" className={styles.plotTitle}>
                줄거리
              </h2>
              <p className={styles.plotText}>{description}</p>
            </section>
          )}
          <section className={styles.section} aria-labelledby="info-title">
            <h2 id="info-title" className={styles.sectionTitle}>
              작품 정보
            </h2>
            <dl className={styles.info}>
              {directors.length > 0 && <InfoRow label="연출" value={names(directors)} />}
              {creators.length > 0 && <InfoRow label="제작" value={names(creators)} />}
              {genres.length > 0 && <InfoRow label="장르" value={genres.join(', ')} />}
              {releaseYear !== null && <InfoRow label="공개" value={String(releaseYear)} />}
              {runtimeMinutes !== null && <InfoRow label="러닝타임" value={`${runtimeMinutes}분`} />}
              {seasons && <InfoRow label="구성" value={seasons} />}
              {certification && <InfoRow label="관람 등급" value={certification} />}
              {countryCodes.length > 0 && <InfoRow label="제작 국가" value={countryCodes.map(countryName).join(', ')} />}
              {voteAverage != null && voteCount != null && (
                <InfoRow label="평점" value={`${voteAverage.toFixed(1)} / 10 (TMDB ${voteCount.toLocaleString('ko-KR')}명)`} />
              )}
            </dl>
          </section>
          <CastSection cast={cast} />
          <section className={styles.section} aria-labelledby="review-title">
            <h2 id="review-title" className={styles.sectionTitle}>
              리뷰
            </h2>
            <p className={styles.empty}>아직 반응 데이터가 없습니다</p>
          </section>
          {ContentPreviewSections && (
            <Suspense fallback={null}>
              <ContentPreviewSections />
            </Suspense>
          )}
          <SimilarSection contentId={contentId} />
        </article>
        <aside className={styles.side} aria-label="작품 액션">
          <RatingCard content={content.data} />
          <WatchActions content={content.data} extra={<WishButton content={content.data} />} />
        </aside>
      </div>
    </Page>
  );
}
