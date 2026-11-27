import { useQueries, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toggleWish, toWork, useActivity } from '@/app/activity';
import type { ContentDetail } from '@/app/api/contract';
import { notify } from '@/app/notice';
import { Icon } from '@/components/atoms/Icon';
import { VisuallyHidden } from '@/components/atoms/VisuallyHidden';
import { ShortsPlayer } from '@/components/organisms/ShortsPlayer';
import { contentQuery } from '@/features/content/api';
import { playableVideo } from '@/features/content/ContentDetailParts';
import { topContentsQuery } from '@/features/home/api';
import { shorts as fallbackShorts } from '@/mocks/previewData';
import styles from './ShortsPage.module.css';

interface Trailer {
  content: ContentDetail;
  rank: number;
  videoKey: string;
}

/** 인기 TOP 10 중 화면 안에서 재생할 수 있는 예고편(YouTube)이 있는 작품만 숏츠로 쓴다 */
function useTrailers() {
  const top = useQuery(topContentsQuery);
  const details = useQueries({
    queries: (top.data ?? []).map(({ content }) => ({ ...contentQuery(content.contentId), retry: false, staleTime: 5 * 60 * 1000 })),
  });
  const trailers: Trailer[] = [];
  details.forEach((detail, index) => {
    const playable = playableVideo(detail.data?.video);
    if (detail.data && playable?.kind === 'embed') trailers.push({ content: detail.data, rank: top.data![index].rank, videoKey: playable.key });
  });
  const loading = top.isPending || details.some((detail) => detail.isPending);
  return { trailers, loading };
}

const embedUrl = (key: string) => {
  const id = encodeURIComponent(key);
  // 자동 재생은 소리를 꺼야 브라우저가 막지 않는다. playlist를 같은 영상으로 주면 반복 재생한다
  return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&controls=0&loop=1&playlist=${id}&playsinline=1&rel=0`;
};

function Nav({ label, onMove }: { label: string; onMove: (step: number) => void }) {
  return (
    <div className={styles.nav}>
      <button type="button" className={styles.navButton} aria-label={`이전 ${label}`} onClick={() => onMove(-1)}>
        <Icon name="chevron-up" size="l" circle />
      </button>
      <button type="button" className={styles.navButton} aria-label={`다음 ${label}`} onClick={() => onMove(1)}>
        <Icon name="chevron-down" size="l" circle />
      </button>
    </div>
  );
}

/** 예고편이 하나도 없을 때 보여 주는 고정 화면(이전 시연 화면) */
function FallbackShorts() {
  const [index, setIndex] = useState(0);
  const current = fallbackShorts[index];
  const move = (step: number) => setIndex((value) => (value + step + fallbackShorts.length) % fallbackShorts.length);
  return (
    <>
      <ShortsPlayer
        key={index}
        className={styles.player}
        video={<img src={current.image} alt={`${current.title} 장면`} />}
        info={{ reason: current.match, title: current.title, tags: current.meta.split(' · '), description: current.description }}
        progress={(index + 1) / fallbackShorts.length}
        onSave={() => notify('예고편이 있는 작품만 보관할 수 있어요.')}
        onShare={() => notify('예고편이 있는 작품만 공유할 수 있어요.')}
        onDetail={() => notify('예고편이 있는 작품만 상세로 이동할 수 있어요.')}
      />
      <Nav label="숏츠" onMove={move} />
    </>
  );
}

function TrailerShorts({ trailers }: { trailers: Trailer[] }) {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const current = trailers[Math.min(index, trailers.length - 1)];
  const { content } = current;
  const saved = useActivity((state) => Boolean(state.wishes[content.contentId]));
  const move = (step: number) => setIndex((value) => (value + step + trailers.length) % trailers.length);
  const detailPath = `/contents/${encodeURIComponent(content.contentId)}`;

  const share = async () => {
    try {
      await navigator.clipboard.writeText(new URL(detailPath, window.location.origin).href);
      notify('작품 링크를 복사했어요.');
    } catch {
      notify('링크를 복사하지 못했어요.');
    }
  };

  return (
    <>
      <ShortsPlayer
        // 다른 숏츠로 넘어가면 줄거리 펼침 상태와 영상을 처음으로 되돌린다
        key={content.contentId}
        className={styles.player}
        video={
          <iframe
            src={embedUrl(current.videoKey)}
            title={`${content.title} 예고편`}
            allow="autoplay; encrypted-media; picture-in-picture"
            tabIndex={-1}
          />
        }
        info={{
          reason: `지금 인기 TOP ${current.rank}`,
          title: content.title,
          tags: [content.releaseYear, ...(content.genreNames ?? []).slice(0, 2)].filter(Boolean).map(String),
          description: content.description ?? '',
        }}
        progress={(index + 1) / trailers.length}
        saved={saved}
        onSave={() => notify(toggleWish(toWork(content)) ? '찜한 작품에 담았어요.' : '찜을 해제했어요.')}
        onShare={() => void share()}
        onDetail={() => void navigate(detailPath)}
      />
      <Nav label="숏츠" onMove={move} />
    </>
  );
}

/**
 * Figma SHORTS-001(줄거리 접힘) · SHORTS-002(펼침).
 * 숏츠 API가 없어 인기 TOP 10의 예고편을 소리 없이 자동 재생한다. 보관은 찜한 작품(마이페이지)에 담는다.
 * 재생할 예고편이 하나도 없으면 고정 화면을 보여 준다
 */
export function ShortsPage() {
  const { trailers, loading } = useTrailers();
  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>
        <VisuallyHidden>숏츠</VisuallyHidden>
      </h1>
      {trailers.length > 0 ? <TrailerShorts trailers={trailers} /> : !loading && <FallbackShorts />}
    </div>
  );
}
