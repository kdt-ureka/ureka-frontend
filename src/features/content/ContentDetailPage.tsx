import { useQuery } from '@tanstack/react-query';
import { Suspense, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import type { ContentDetail } from '@/app/api/contract';
import { ContentPreviewSections, PREVIEW_FEATURES } from '@/app/previewFeatures';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { OttLogo, ottServiceOf } from '@/components/atoms/OttLogo';
import { RatingInput } from '@/components/molecules/RatingInput';
import { StateView } from '@/components/molecules/StateView';
import { OttWatchModal } from '@/components/organisms/OttWatchModal';
import { catalogsQuery } from '@/features/persona/api';
import { LoadError } from '@/features/shared/LoadError';
import { Page } from '@/features/shared/Page';
import { isNotFound } from '@/features/shared/errors';
import { contentQuery } from './api';
import { isWatchable, useWatchLink } from './watch';
import styles from './ContentDetailPage.module.css';

const DEFAULT_STILL = '/assets/figma/content/still.webp';

const names = (people: ContentDetail['cast']) => people.map((person) => person.name).join(', ');

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.infoRow}>
      <dt className={styles.infoLabel}>{label}</dt>
      <dd className={styles.infoValue}>{value}</dd>
    </div>
  );
}

/** Figma ‘보러 가기’ 버튼 → Modal · OTT 보러 가기. 볼 수 없는 시청처는 버튼 아래에 안내만 한다 */
function WatchActions({ content }: { content: ContentDetail }) {
  const watch = useWatchLink(content.contentId);
  const [open, setOpen] = useState(false);
  if (content.watchProviders.length === 0) return <p className={styles.watchHint}>시청처 정보가 없어요.</p>;
  const available = content.watchProviders.filter(isWatchable);
  const unavailable = content.watchProviders.filter((provider) => !isWatchable(provider));

  const select = (ottProviderId: string) => {
    // 새 창은 클릭 안에서 열어야 막히지 않는다. 기록·이동은 useWatchLink가 맡는다
    void watch.open(ottProviderId);
    setOpen(false);
  };

  return (
    <>
      {available.length > 0 && (
        <Button size="l" fullWidth loading={watch.pending} onClick={() => setOpen(true)}>
          보러 가기
        </Button>
      )}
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

/** Figma CONTENT-001 · 기본. 가운데 본문 카드 + 오른쪽 평가·보러 가기 */
export function ContentDetailPage() {
  const { contentId = '' } = useParams();
  const navigate = useNavigate();
  const { key } = useLocation();
  const content = useQuery(contentQuery(contentId));
  const catalogs = useQuery(catalogsQuery);
  const [rating, setRating] = useState(0);
  const [failedStills, setFailedStills] = useState<string[]>([]);

  if (content.isPending) return <StateView kind="loading" />;
  if (content.isError) {
    if (isNotFound(content.error))
      return <StateView kind="empty" title="작품을 찾을 수 없어요" actionLabel="검색으로" onAction={() => navigate('/search')} />;
    return <LoadError error={content.error} onRetry={() => void content.refetch()} />;
  }

  const { title, originalTitle, releaseYear, runtimeMinutes, description, genreIds, cast, directors, certification, watchProviders } =
    content.data;
  // 작품의 가로 그림이 없거나 못 불러오면 포스터, 그것도 안 되면 기본 그림을 쓴다
  const stillSrc = [content.data.backdropUrl, content.data.posterUrl].find((src) => src && !failedStills.includes(src)) ?? DEFAULT_STILL;
  const genres = genreIds.flatMap((id) => catalogs.data?.genres.find((genre) => genre.id === id)?.label ?? []);
  const meta = [releaseYear, genres.join(' · ') || '콘텐츠', runtimeMinutes !== null ? `${runtimeMinutes}분` : null]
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
          <div className={styles.still}>
            <img
              className={styles.stillImage}
              src={stillSrc}
              alt={`${title} 미리보기`}
              onError={() => stillSrc !== DEFAULT_STILL && setFailedStills((failed) => [...failed, stillSrc])}
            />
            <img className={styles.play} src="/assets/figma/content/play.svg" alt="" width={96} height={96} />
          </div>
          <header className={styles.heading}>
            <p className={styles.meta}>{meta}</p>
            <h1 className={styles.title}>{title}</h1>
            {watchProviders.length > 0 && (
              <span className={styles.logos}>
                {watchProviders.map((provider) => (
                  <OttLogo key={provider.ottProviderId} service={ottServiceOf(provider.name)} size="m" decorative />
                ))}
              </span>
            )}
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
              {cast.length > 0 && <InfoRow label="출연" value={names(cast)} />}
              {genres.length > 0 && <InfoRow label="장르" value={genres.join(', ')} />}
              {releaseYear !== null && <InfoRow label="공개" value={String(releaseYear)} />}
              {runtimeMinutes !== null && <InfoRow label="러닝타임" value={`${runtimeMinutes}분`} />}
              {certification && <InfoRow label="관람 등급" value={certification} />}
            </dl>
          </section>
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
        </article>
        <aside className={styles.side} aria-label="작품 액션">
          {PREVIEW_FEATURES && (
            <div className={styles.ratingCard}>
              <p className={styles.ratingTitle}>이 작품 보셨나요?</p>
              <RatingInput value={rating} label={`${title} 별점`} onChange={setRating} />
            </div>
          )}
          <WatchActions content={content.data} />
        </aside>
      </div>
    </Page>
  );
}
