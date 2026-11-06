import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { returnState } from '@/app/returnPath';
import type { Catalogs, RecommendationItem, RecommendationResult } from '@/app/api/contract';
import { notify } from '@/app/notice';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { ottServiceOf } from '@/components/atoms/OttLogo';
import { Button } from '@/components/atoms/Button';
import { Dialog } from '@/components/organisms/Dialog';
import { RecCard } from '@/components/organisms/RecCard';
import { isWatchable, useWatchLink } from '@/features/content/watch';
import { catalogsQuery } from '@/features/persona/api';
import forms from '@/features/shared/forms.module.css';
import { ignoreContent } from './api';
import styles from './ChatPage.module.css';

function metaOf({ content }: RecommendationItem, catalogs: Catalogs | undefined) {
  const genres = content.genreIds.flatMap((id) => catalogs?.genres.find((genre) => genre.id === id)?.label ?? []);
  return [...genres, content.runtimeMinutes === null ? null : `${content.runtimeMinutes}분`].filter(Boolean).join(' · ');
}

function Card({ item, onIgnored }: { item: RecommendationItem; onIgnored: () => void }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const status = useSessionStatus();
  const catalogs = useQuery(catalogsQuery);
  const { content, externalRating, watchProviders, reason } = item;
  const watchable = watchProviders.filter(isWatchable);
  const [picking, setPicking] = useState(false);
  const watch = useWatchLink(content.contentId);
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
        variant="result"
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
      <Dialog open={picking} title="어디서 볼까요?" onClose={() => setPicking(false)}>
        <div className={forms.actions}>
          {watchable.map((provider) => (
            <Button
              key={provider.ottProviderId}
              variant="secondary"
              disabled={watch.pending}
              onClick={() => {
                setPicking(false);
                void watch.open(provider.ottProviderId);
              }}
            >
              {provider.name}
            </Button>
          ))}
        </div>
      </Dialog>
    </>
  );
}

export function RecommendationList({ recommendation }: { recommendation: RecommendationResult }) {
  const [ignored, setIgnored] = useState<string[]>([]);
  const { items, shortage } = recommendation;
  if (items.length === 0) return <p className={forms.hint}>조건에 맞는 작품을 찾지 못했어요. 조건을 바꿔 다시 물어봐 주세요.</p>;
  return (
    <div className={styles.cards}>
      {shortage && <p className={forms.hint}>{`조건에 맞는 작품이 ${items.length}편만 있어요.`}</p>}
      {items
        .filter((item) => !ignored.includes(item.content.contentId))
        .map((item) => (
          <Card key={item.content.contentId} item={item} onIgnored={() => setIgnored((current) => [...current, item.content.contentId])} />
        ))}
    </div>
  );
}
