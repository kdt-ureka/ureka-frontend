import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Catalogs, RecommendationItem } from '@/app/api/contract';
import { notify } from '@/app/notice';
import { ottServiceOf } from '@/components/atoms/OttLogo';
import { OttWatchModal } from '@/components/organisms/OttWatchModal';
import { RecCard } from '@/components/organisms/RecCard';
import { ignoreContent } from '@/features/chat/api';
import { isWatchable, useWatchLink } from '@/features/content/watch';
import { catalogsQuery } from '@/features/persona/api';
import { dismissAgent } from './agentStore';
import styles from './Agent.module.css';

/** Figma 메타 줄: ‘범죄·액션 스릴러 · 90분’ (채팅 카드와 같다. 장르끼리는 가운뎃점으로 붙인다) */
function metaOf({ content }: RecommendationItem, catalogs: Catalogs | undefined) {
  const genres = content.genreIds.flatMap((id) => catalogs?.genres.find((genre) => genre.id === id)?.label ?? []).join('·');
  return [genres || null, content.runtimeMinutes === null ? null : `${content.runtimeMinutes}분`].filter(Boolean).join(' · ');
}

/**
 * Figma Agent 결과 카드(6650:55702, PD 리뷰 #133 12/13). 채팅 추천 카드와 같은 카드에서 줄거리를 빼고 240 × 376으로 쓴다.
 * 가장 잘 맞는 작품은 border/focus 1.5 테두리와 위의 ‘유레카 Pick !’ 말풍선(88 × 36, 카드 위 7)으로 표시한다
 */
export function AgentCard({ item, best, onIgnored }: { item: RecommendationItem; best: boolean; onIgnored: () => void }) {
  const navigate = useNavigate();
  const catalogs = useQuery(catalogsQuery);
  const { content, externalRating, watchProviders, reason } = item;
  const watchable = watchProviders.filter(isWatchable);
  const watch = useWatchLink(content.contentId);
  const [picking, setPicking] = useState(false);
  const ignore = useMutation({
    mutationFn: () => ignoreContent(content.contentId),
    onSuccess: onIgnored,
    onError: () => notify('추천에서 제외하지 못했어요. 다시 시도해 주세요.'),
  });

  return (
    <div className={styles.cardSlot}>
      <div className={styles.pickRow}>
        {best && (
          <p className={styles.pick}>
            <svg className={styles.pickShape} width="88" height="37" viewBox="0 0 88 37" aria-hidden="true">
              <path d="M80 0C84.4183 0 88 3.58172 88 8V24C88 28.4183 84.4183 32 80 32H46.8652L43.5 36.0479L40.1348 32H8C3.58172 32 0 28.4183 0 24V8C0 3.58172 3.58172 0 8 0H80Z" />
            </svg>
            <span className={styles.pickLabel}>
              유레카 P<span className={styles.pickEn}>ick !</span>
            </span>
          </p>
        )}
      </div>
      <RecCard
        variant="agent"
        highlight={best}
        title={content.title}
        rating={externalRating ? String(externalRating.value) : null}
        meta={metaOf(item, catalogs.data)}
        plot=""
        reason={reason}
        services={watchable.map((provider) => ottServiceOf(provider.name))}
        stillSrc={content.posterUrl ?? undefined}
        watchUnavailable={watchable.length === 0}
        watchBusy={watch.pending}
        onWatch={() => (watchable.length > 1 ? setPicking(true) : watchable[0] && void watch.open(watchable[0].ottProviderId))}
        onDetail={() => {
          dismissAgent();
          void navigate(`/contents/${encodeURIComponent(content.contentId)}`);
        }}
        onDismiss={() => ignore.mutate()}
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
    </div>
  );
}
