import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Catalogs, RecommendationItem } from '@/app/api/contract';
import { Icon } from '@/components/atoms/Icon';
import { ottServiceOf } from '@/components/atoms/OttLogo';
import { OttLogos } from '@/components/molecules/OttLogos';
import { OttWatchModal } from '@/components/organisms/OttWatchModal';
import { runtimeLabel } from '@/features/content/labels';
import { isWatchable, useWatchLink } from '@/features/content/watch';
import { catalogsQuery } from '@/features/persona/api';
import { cx } from '@/lib/cx';
import { dismissAgent } from './agentStore';
import styles from './Agent.module.css';

/** Figma 메타 줄: ‘범죄·액션 스릴러 · 1시간 50분’ (장르는 가운뎃점으로 붙인다) */
function metaOf({ content }: RecommendationItem, catalogs: Catalogs | undefined) {
  const genres = content.genreIds.flatMap((id) => catalogs?.genres.find((genre) => genre.id === id)?.label ?? []).join('·');
  return [genres || null, content.runtimeMinutes === null ? null : runtimeLabel(content.runtimeMinutes)].filter(Boolean).join(' · ');
}

/**
 * Figma Agent 결과 카드(6122:22859) 250×348. 작품 소개 없이 추천 근거만 보여 준다(#131).
 * 가장 잘 맞는 작품은 포커스 테두리(border/focus 3)와 ‘이 작품이 가장 잘 맞으실것 같아요!’ 말풍선으로 표시한다
 */
export function AgentCard({ item, best }: { item: RecommendationItem; best: boolean }) {
  const navigate = useNavigate();
  const catalogs = useQuery(catalogsQuery);
  const { content, externalRating, watchProviders, reason } = item;
  const watchable = watchProviders.filter(isWatchable);
  const watch = useWatchLink(content.contentId);
  const [picking, setPicking] = useState(false);
  const [wished, setWished] = useState(false);
  const go = (path: string) => {
    dismissAgent();
    void navigate(path);
  };

  return (
    <div className={styles.cardSlot}>
      {best && (
        <p className={styles.bestTip}>
          <span className={styles.bestBubble}>이 작품이 가장 잘 맞으실것 같아요!</span>
          <span className={styles.bestArrow} aria-hidden="true" />
        </p>
      )}
      <article className={cx(styles.card, best && styles.cardBest)} aria-label={content.title}>
        {content.posterUrl ? <img className={styles.cardImage} src={content.posterUrl} alt="" /> : <span className={styles.cardImage} />}
        <div className={styles.cardPanel}>
          <div className={styles.cardTabRow}>
            <svg className={styles.cardTabCorner} width="8" height="21" viewBox="0 0 8 21" aria-hidden="true">
              <path d="M8 0v21H0z" />
            </svg>
            <button type="button" className={styles.cardDetail} onClick={() => go(`/contents/${encodeURIComponent(content.contentId)}`)}>
              작품 상세보기
              <Icon name="link-external" size="s" />
            </button>
          </div>
          <div className={styles.cardBody}>
            <div className={styles.cardInfo}>
              <div className={styles.cardHeading}>
                <h3 className={styles.cardTitle}>{content.title}</h3>
                {externalRating && (
                  <span className={styles.cardRating}>
                    <Icon name="star" size="s" className={styles.cardStar} />
                    {externalRating.value}
                  </span>
                )}
              </div>
              <div className={styles.cardMeta}>
                <span>{metaOf(item, catalogs.data)}</span>
                <OttLogos services={watchable.map((provider) => ottServiceOf(provider.name))} />
              </div>
            </div>
            <div className={styles.cardWhy}>
              <p className={styles.cardWhyLabel}>추천 근거</p>
              <ul className={styles.cardReason}>
                <li>{reason}</li>
              </ul>
            </div>
            <div className={styles.cardActions}>
              <button
                type="button"
                className={styles.cardWatch}
                disabled={watch.pending || watchable.length === 0}
                onClick={() => (watchable.length > 1 ? setPicking(true) : watchable[0] && void watch.open(watchable[0].ottProviderId))}
              >
                보러 가기
              </button>
              <button
                type="button"
                className={styles.cardWish}
                aria-label="찜하기"
                aria-pressed={wished}
                onClick={() => setWished((value) => !value)}
              >
                <Icon name="heart" size="m" />
              </button>
            </div>
          </div>
        </div>
      </article>
      <OttWatchModal
        open={picking}
        options={watchable.map((provider) => ({ id: provider.ottProviderId, service: ottServiceOf(provider.name), name: provider.name }))}
        busy={watch.pending}
        onClose={() => setPicking(false)}
        onSelect={(ottProviderId) => {
          setPicking(false);
          void watch.open(ottProviderId);
        }}
      />
    </div>
  );
}
