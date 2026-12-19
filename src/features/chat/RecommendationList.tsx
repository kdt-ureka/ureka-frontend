import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { returnState } from '@/app/returnPath';
import type { Catalogs, RecommendationItem, RecommendationResult } from '@/app/api/contract';
import { notify } from '@/app/notice';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { ottServiceOf } from '@/components/atoms/OttLogo';
import { OttWatchModal } from '@/components/organisms/OttWatchModal';
import { RecCard } from '@/components/organisms/RecCard';
import { isWatchable, useWatchLink } from '@/features/content/watch';
import { catalogsQuery } from '@/features/persona/api';
import { ignoreContent } from './api';
import styles from './ChatPage.module.css';

function metaOf({ content }: RecommendationItem, catalogs: Catalogs | undefined) {
  // Figma 6322:30940: ‘범죄·액션 스릴러 · 90분’ — 장르끼리는 가운뎃점으로 붙인다
  const genres = content.genreIds.flatMap((id) => catalogs?.genres.find((genre) => genre.id === id)?.label ?? []).join('·');
  return [genres || null, content.runtimeMinutes === null ? null : `${content.runtimeMinutes}분`].filter(Boolean).join(' · ');
}

function Card({ item, recommendationRunId, onIgnored }: { item: RecommendationItem; recommendationRunId: string; onIgnored: () => void }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const status = useSessionStatus();
  const catalogs = useQuery(catalogsQuery);
  const { content, externalRating, watchProviders, reason } = item;
  const watchable = watchProviders.filter(isWatchable);
  const [picking, setPicking] = useState(false);
  const watch = useWatchLink(content.contentId, status === 'member' ? recommendationRunId : undefined);
  const ignore = useMutation({
    mutationFn: () => ignoreContent(content.contentId),
    onSuccess: onIgnored,
    onError: () => notify('추천에서 제외하지 못했어요. 다시 시도해 주세요.'),
  });

  const dismiss = () => {
    if (status === 'member') {
      ignore.mutate();
      return;
    }
    notify('로그인하면 추천에서 제외할 수 있어요.');
    void navigate('/login', { state: returnState(pathname) });
  };

  return (
    <>
      <RecCard
        title={content.title}
        rating={externalRating ? String(externalRating.value) : null}
        meta={metaOf(item, catalogs.data)}
        plot={content.description ?? ''}
        reason={reason}
        services={watchable.map((provider) => ottServiceOf(provider.name))}
        stillSrc={content.posterUrl ?? undefined}
        watchUnavailable={watchable.length === 0}
        watchBusy={watch.pending}
        onWatch={() => (watchable.length > 1 ? setPicking(true) : watchable[0] && void watch.open(watchable[0].ottProviderId))}
        onDetail={() => navigate(`/contents/${encodeURIComponent(content.contentId)}`)}
        onDismiss={dismiss}
      />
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
    </>
  );
}

/** Figma REC-001(4778:18997): 답변 아래 데이터 출처 한 줄, 그 아래 추천 카드 최대 3장 */
export function RecommendationList({ recommendation }: { recommendation: RecommendationResult }) {
  const [ignored, setIgnored] = useState<string[]>([]);
  const { items, shortage } = recommendation;
  if (items.length === 0) return <p className={styles.hint}>조건에 맞는 작품을 찾지 못했어요. 조건을 바꿔 다시 물어봐 주세요.</p>;
  return (
    <div className={styles.recommendation}>
      {/* Figma 최종안(6186:28027) 문구 그대로. 두 칸 띄움도 시안과 같다 */}
      <p className={styles.source}>TMDB / Justwatch{'\u00a0 '}데이터기반으로 제공됩니다</p>
      {shortage && <p className={styles.hint}>{`조건에 맞는 작품이 ${items.length}편만 있어요.`}</p>}
      <div className={styles.cards}>
        {items
          .filter((item) => !ignored.includes(item.content.contentId))
          .map((item) => (
            <Card
              key={item.content.contentId}
              item={item}
              recommendationRunId={recommendation.recommendationId}
              onIgnored={() => setIgnored((current) => [...current, item.content.contentId])}
            />
          ))}
      </div>
    </div>
  );
}
