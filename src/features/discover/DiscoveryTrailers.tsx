import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/atoms/Icon';
import { IconButton } from '@/components/atoms/IconButton';
import { contentQuery } from '@/features/content/api';
import { playableVideo, YouTubeVideo } from '@/features/content/ContentDetailParts';
import { topContentsQuery } from '@/features/home/api';
import { editorialWorkQuery } from './api';
import { discoverArtwork } from './editorial';
import styles from './DiscoveryPage.module.css';

interface TrailerCandidate {
  key: string;
  title: string;
  year: number;
  /** 목록에서 받은 줄거리. 상세를 받으면 상세(TMDB) 줄거리를 쓴다 */
  description?: string;
  poster?: string;
  youtube?: string;
  contentId?: string;
}

const sampleTrailers: TrailerCandidate[] = [
  {
    key: 'pride',
    title: '오만과 편견',
    year: 2005,
    poster: discoverArtwork + 'trailer-pride.webp',
    youtube: 'Ur_DIHs92NM',
  },
  {
    key: 'mood',
    title: '화양연화',
    year: 2000,
    poster: discoverArtwork + 'mood-still.webp',
    youtube: 'WJj9-t2A-_o',
  },
];

function Trailer({ candidate }: { candidate: TrailerCandidate }) {
  const [playing, setPlaying] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const descId = useId();
  const content = useQuery({ ...contentQuery(candidate.contentId ?? ''), enabled: Boolean(candidate.contentId), retry: false });
  const editorial = useQuery({ ...editorialWorkQuery({ title: candidate.title, year: candidate.year }), enabled: !candidate.contentId });
  const work = content.data ?? editorial.data;
  const video = playableVideo(work?.video);
  const key = video?.kind === 'embed' ? video.key : candidate.youtube;
  const image = candidate.poster ?? work?.backdropUrl ?? work?.posterUrl;
  const detailPath = work?.contentId ?? candidate.contentId;
  const description = work?.description || candidate.description;

  return (
    <>
      <div className={styles.screen}>
        {playing && key ? (
          <YouTubeVideo videoKey={key} title={`${candidate.title} 예고편`} autoplay />
        ) : (
          <>
            {image && <img src={image} alt="" className={styles.trailerStill} />}
            {key ? (
              <IconButton
                className={styles.play}
                icon="play"
                label={`${candidate.title} 예고편 재생`}
                size="l"
                variant="secondary"
                onClick={() => setPlaying(true)}
              />
            ) : (
              <span className={styles.videoStatus} role="status">
                {content.isFetching ? '예고편을 불러오는 중이에요.' : '재생할 예고편이 없어요. 다음 작품을 볼 수 있어요.'}
              </span>
            )}
          </>
        )}
      </div>
      <div className={styles.trailerInfo}>
        {/* Figma SHORTS-001 작품 정보(4914:45158): 추천 이유 · 제목 묶음 130 | 세로선 | 줄거리 607 */}
        <div className={styles.trailerText}>
          {candidate.key === 'pride' && <p className={styles.reason}>● 재밌게 본 ‘오늘도 한끼’와 비슷해요</p>}
          <div className={styles.trailerRow}>
            <div className={styles.trailerTitle}>
              <h2>{candidate.title}</h2>
              <p>{['영화', String(candidate.year)].filter((text) => text !== '0').join(' · ')}</p>
            </div>
            <span className={styles.trailerRule} aria-hidden="true" />
            {/* PD 리뷰(#112): 줄거리는 작품 상세와 같은 TMDB 줄거리를 쓴다. 받지 못하면 비워 둔다 */}
            {description && (
              <div className={styles.trailerDesc} data-expanded={expanded || undefined}>
                <p id={descId}>{description}</p>
                <button type="button" aria-expanded={expanded} aria-controls={descId} onClick={() => setExpanded((value) => !value)}>
                  {expanded ? '접기' : '더보기'}
                </button>
              </div>
            )}
          </div>
        </div>
        {detailPath ? (
          <Link className={styles.detailAction} to={`/contents/${encodeURIComponent(detailPath)}`}>
            <Icon name="link-external" size="l" />
            작품 상세
          </Link>
        ) : (
          <Link className={styles.detailAction} to={`/search/results?${new URLSearchParams({ q: candidate.title, type: 'content' })}`}>
            <Icon name="search" size="l" />
            작품 검색
          </Link>
        )}
      </div>
    </>
  );
}

export function DiscoveryTrailers() {
  const [index, setIndex] = useState(0);
  const top = useQuery(topContentsQuery);
  const trailers = [
    ...sampleTrailers,
    ...(top.data ?? []).flatMap(({ content }): TrailerCandidate[] =>
      sampleTrailers.some((sample) => sample.title === content.title && sample.year === content.releaseYear)
        ? []
        : [
            {
              key: content.contentId,
              title: content.title,
              year: content.releaseYear ?? 0,
              description: content.description ?? undefined,
              poster: content.posterUrl ?? undefined,
              contentId: content.contentId,
            },
          ],
    ),
  ];
  const change = (step: number) => setIndex((value) => (value + step + trailers.length) % trailers.length);
  const selected = trailers[index % trailers.length];

  return (
    <section className={styles.trailers} aria-labelledby="discover-heading">
      <h1 id="discover-heading">취향의 발견</h1>
      <div className={styles.videoArea}>
        <Trailer key={selected.key} candidate={selected} />
        <div className={styles.trailerNav} aria-label="예고편 이동">
          <IconButton icon="chevron-up" label="이전 예고편" variant="secondary" onClick={() => change(-1)} />
          <IconButton icon="chevron-down" label="다음 예고편" variant="secondary" onClick={() => change(1)} />
        </div>
      </div>
    </section>
  );
}
