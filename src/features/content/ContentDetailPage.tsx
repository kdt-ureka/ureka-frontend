import { useQuery } from '@tanstack/react-query';
import { Suspense } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import type { ContentDetail } from '@/app/api/contract';
import { ContentPreviewSections, PREVIEW_FEATURES } from '@/app/previewFeatures';
import { Button } from '@/components/atoms/Button';
import { OttLogo, ottServiceOf } from '@/components/atoms/OttLogo';
import { Tag } from '@/components/atoms/Tag';
import { FieldRow } from '@/components/molecules/FieldRow';
import { StateView } from '@/components/molecules/StateView';
import { catalogsQuery } from '@/features/persona/api';
import { LoadError } from '@/features/shared/LoadError';
import { Page } from '@/features/shared/Page';
import { isNotFound } from '@/features/shared/errors';
import forms from '@/features/shared/forms.module.css';
import { contentQuery } from './api';
import { isWatchable, useWatchLink } from './watch';
import styles from './ContentDetailPage.module.css';

const names = (people: ContentDetail['cast']) => people.map((person) => person.name).join(', ');

function WatchProviders({ content }: { content: ContentDetail }) {
  const watch = useWatchLink(content.contentId);
  if (content.watchProviders.length === 0) return <p className={forms.hint}>시청처 정보가 없어요.</p>;
  return (
    <ul className={styles.providers}>
      {content.watchProviders.map((provider) => (
        <li key={provider.ottProviderId} className={styles.provider}>
          <span className={styles.providerName}>
            <OttLogo service={ottServiceOf(provider.name)} size="s" decorative />
            <span>{provider.name}</span>
          </span>
          {isWatchable(provider) ? (
            <Button
              size="s"
              aria-label={`${provider.name}에서 보러 가기`}
              disabled={watch.pending}
              onClick={() => void watch.open(provider.ottProviderId)}
            >
              보러 가기
            </Button>
          ) : (
            <span className={forms.hint}>지금은 이용할 수 없어요</span>
          )}
        </li>
      ))}
    </ul>
  );
}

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
  const genres = genreIds.flatMap((id) => catalogs.data?.genres.find((genre) => genre.id === id)?.label ?? []);

  return (
    <Page title="작품 상세" description={originalTitle ?? undefined} className={styles.detailPage}>
      <div className={styles.detailLayout}>
        <div className={styles.detailMain}>
          <button type="button" className={styles.back} onClick={() => (key === 'default' ? navigate('/search') : navigate(-1))}>
            ← 추천 결과로 돌아가기
          </button>
          <div className={styles.video} data-duration={runtimeMinutes !== null ? `${runtimeMinutes}분` : undefined}>
            <img src="/assets/figma/content/still.webp" alt={`${title} 미리보기`} />
            <span className={styles.play} aria-hidden="true">
              ▶
            </span>
          </div>
          <div className={styles.titleBlock}>
            <p className={styles.meta}>
              {[releaseYear, genres.join(' · ') || '콘텐츠', runtimeMinutes !== null ? `${runtimeMinutes}분` : null]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <h1>{title}</h1>
          </div>
          <div className={styles.summary}>
            <div className={forms.section}>
              <div className={forms.chips}>
                {genres.map((genre) => (
                  <Tag key={genre}>{genre}</Tag>
                ))}
              </div>
              {releaseYear !== null && <FieldRow label="공개" value={String(releaseYear)} />}
              {runtimeMinutes !== null && <FieldRow label="러닝타임" value={`${runtimeMinutes}분`} />}
              {certification && <FieldRow label="관람 등급" value={certification} />}
              {directors.length > 0 && <FieldRow label="연출" value={names(directors)} />}
              {cast.length > 0 && <FieldRow label="출연" value={names(cast)} />}
            </div>
          </div>
          {description && (
            <section className={forms.section}>
              <h2 className={forms.sectionTitle}>줄거리</h2>
              <p className={styles.plot}>{description}</p>
            </section>
          )}
          <section className={forms.section}>
            <h2 className={forms.sectionTitle}>리뷰</h2>
            <p className={forms.hint}>아직 반응 데이터가 없습니다</p>
          </section>
          {ContentPreviewSections && (
            <Suspense fallback={null}>
              <ContentPreviewSections />
            </Suspense>
          )}
        </div>
        <aside className={styles.sideActions} aria-label="작품 액션">
          {PREVIEW_FEATURES && (
            <>
              <p>이 작품 보셨나요?</p>
              <div className={styles.stars}>☆ ☆ ☆ ☆ ☆</div>
            </>
          )}
          <WatchProviders content={content.data} />
        </aside>
      </div>
      <div className={forms.actions}>
        <Button variant="ghost" onClick={() => (key === 'default' ? navigate('/search') : navigate(-1))}>
          돌아가기
        </Button>
      </div>
    </Page>
  );
}
