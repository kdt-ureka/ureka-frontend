import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notify } from '@/app/notice';
import { Icon } from '@/components/atoms/Icon';
import { VisuallyHidden } from '@/components/atoms/VisuallyHidden';
import { StateView } from '@/components/molecules/StateView';
import { ShortsPlayer } from '@/components/organisms/ShortsPlayer';
import { contentQuery } from '@/features/content/api';
import { playableVideo, YouTubeVideo } from '@/features/content/ContentDetailParts';
import { topContentsQuery } from '@/features/home/api';
import { LoadError } from '@/features/shared/LoadError';
import styles from './ShortsPage.module.css';

export function ShortsPage() {
  const navigate = useNavigate();
  const top = useQuery(topContentsQuery);
  const candidates = top.data ?? [];
  const [index, setIndex] = useState(0);
  const [saved, setSaved] = useState<ReadonlySet<string>>(new Set());
  const current = candidates[index % candidates.length]?.content;
  const contentId = current?.contentId ?? '';
  const detail = useQuery({ ...contentQuery(contentId), enabled: Boolean(current), retry: false });
  const playable = playableVideo(detail.data?.video);
  const canMove = candidates.length > 1;
  const move = (step: number) => {
    setIndex((value) => (value + step + candidates.length) % candidates.length);
  };

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>
        <VisuallyHidden>숏츠</VisuallyHidden>
      </h1>
      {top.isPending && <StateView kind="loading" />}
      {top.isError && !current && <LoadError error={top.error} onRetry={() => void top.refetch()} />}
      {top.isSuccess && !current && <StateView kind="empty" title="보여드릴 작품이 없어요." />}
      {current && (
        <>
          <ShortsPlayer
            key={contentId}
            className={styles.player}
            nativeControls
            video={
              detail.isPending ? (
                <p className={styles.unavailable} role="status">
                  예고편을 불러오는 중이에요.
                </p>
              ) : playable?.kind === 'embed' ? (
                <YouTubeVideo videoKey={playable.key} title={`${current.title} 예고편`} />
              ) : (
                <p className={styles.unavailable} role="status">
                  {detail.isError ? '예고편을 불러오지 못했어요.' : '이 작품은 여기서 재생할 예고편이 없어요.'}
                  {canMove && ' 다음 숏츠 버튼으로 넘어갈 수 있어요.'}
                </p>
              )
            }
            info={{
              title: current.title,
              tags: detail.data?.genreNames,
              description: detail.data?.description ?? current.description ?? '',
            }}
            saved={saved.has(contentId)}
            onSave={() =>
              setSaved((value) => {
                const next = new Set(value);
                if (!next.delete(contentId)) next.add(contentId);
                return next;
              })
            }
            onShare={() => notify('숏츠 공유는 준비 중입니다.')}
            onDetail={() => navigate(`/contents/${encodeURIComponent(contentId)}`)}
          />
          {canMove && (
            <div className={styles.nav}>
              <button type="button" className={styles.navButton} aria-label="이전 숏츠" onClick={() => move(-1)}>
                <Icon name="chevron-up" size="l" circle />
              </button>
              <button type="button" className={styles.navButton} aria-label="다음 숏츠" onClick={() => move(1)}>
                <Icon name="chevron-down" size="l" circle />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
