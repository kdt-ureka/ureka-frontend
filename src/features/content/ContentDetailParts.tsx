import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { CastMember, ContentDetail, ContentVideo } from '@/app/api/contract';
import { Icon } from '@/components/atoms/Icon';
import { Poster } from '@/components/atoms/Poster';
import { catalogsQuery } from '@/features/persona/api';
import { similarContentsQuery } from './api';
import { runtimeLabel } from './labels';
import styles from './ContentDetailPage.module.css';

const CAST_LIMIT = 12;

const VIDEO_LABELS: Record<string, string> = { Trailer: '예고편', Teaser: '티저', Clip: '영상' };
const videoLabel = (video: ContentVideo) => VIDEO_LABELS[video.type] ?? '영상';

/** 새 창으로 열어도 되는 영상 사이트. 주소는 외부에서 수집한 값이라 여기 있는 곳만 링크로 만든다 */
const VIDEO_LINK_HOSTS = ['youtube.com', 'youtu.be', 'vimeo.com'];

type Playable = { kind: 'embed'; key: string } | { kind: 'link'; url: string };

/**
 * 재생해도 되는 영상인지 확인한다. YouTube는 주소가 아니라 영상 키만 써서 화면 안에서 재생한다.
 * 그 밖의 영상은 https이고 허용한 사이트일 때만 링크로 만든다. javascript:, data:, 모르는 도메인은 재생 버튼을 숨긴다
 */
export function playableVideo(video: ContentVideo | null | undefined): Playable | null {
  if (!video) return null;
  if (video.site === 'YouTube') return video.key ? { kind: 'embed', key: video.key } : null;
  try {
    const url = new URL(video.url);
    const host = url.hostname.toLowerCase();
    const allowed = VIDEO_LINK_HOSTS.some((name) => host === name || host.endsWith(`.${name}`));
    return url.protocol === 'https:' && allowed ? { kind: 'link', url: url.href } : null;
  } catch {
    return null;
  }
}

export function YouTubeVideo({
  videoKey,
  title,
  className,
  autoplay = false,
  muted = false,
}: {
  videoKey: string;
  title: string;
  className?: string;
  autoplay?: boolean;
  /** 브라우저는 소리 없는 영상만 저절로 재생한다. 들어오자마자 재생할 때 쓴다 */
  muted?: boolean;
}) {
  return (
    <iframe
      className={className}
      src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoKey)}?autoplay=${autoplay ? 1 : 0}${muted ? '&mute=1' : ''}&rel=0`}
      title={title}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
    />
  );
}

/**
 * 상세 상단 그림과 대표 영상. 그림은 배경 → 포스터 순으로 쓰고, 못 불러오면 다음 것으로 넘어간다.
 * 포스터는 세로 그림이라 자르지 않고, 흐리게 깐 같은 그림 위에 전체를 세운다.
 * 그림이 하나도 없으면 필름 아이콘이 있는 빈 칸을 보여 준다. 다른 작품의 그림을 대신 쓰지 않는다.
 * 재생해도 되는 영상일 때만 재생 버튼을 보여 준다. YouTube는 화면 안에서 재생하고, 허용한 다른 사이트는 새 창으로 연다
 */
export function ContentStill({ content }: { content: ContentDetail }) {
  const [failed, setFailed] = useState<string[]>([]);
  const [playing, setPlaying] = useState(false);
  const { title, video } = content;
  const playable = playableVideo(video);
  const usable = (src?: string | null) => (src && !failed.includes(src) ? src : null);
  const backdrop = usable(content.backdropUrl);
  const poster = backdrop ? null : usable(content.posterUrl);
  const alt = `${title} 미리보기`;
  const fail = (src: string) => () => setFailed((items) => [...items, src]);

  if (playing && video && playable?.kind === 'embed') {
    return (
      <div className={`${styles.still} ${styles.stillPlaying}`}>
        <YouTubeVideo className={styles.stillVideo} videoKey={playable.key} title={`${title} ${videoLabel(video)}`} autoplay />
      </div>
    );
  }
  const playIcon = <img src="/assets/figma/content/play.svg" alt="" width={96} height={96} />;
  return (
    <div className={styles.still}>
      {backdrop && <img className={styles.stillImage} src={backdrop} alt={alt} onError={fail(backdrop)} />}
      {poster && (
        <>
          <img className={styles.stillBlur} src={poster} alt="" aria-hidden="true" />
          <img className={styles.stillPoster} src={poster} alt={alt} onError={fail(poster)} />
        </>
      )}
      {!backdrop && !poster && (
        <span className={styles.stillEmpty} role="img" aria-label={`${title} 그림 없음`}>
          {!playable && <Icon name="film" size="l" />}
        </span>
      )}
      {video && playable?.kind === 'embed' && (
        <button type="button" className={styles.play} aria-label={`${videoLabel(video)} 재생`} onClick={() => setPlaying(true)}>
          {playIcon}
        </button>
      )}
      {video && playable?.kind === 'link' && (
        <a className={styles.play} href={playable.url} target="_blank" rel="noreferrer" aria-label={`${videoLabel(video)} 보기 (새 창)`}>
          {playIcon}
        </a>
      )}
    </div>
  );
}

function CastPhoto({ member }: { member: CastMember }) {
  const [failed, setFailed] = useState(false);
  return member.profileUrl && !failed ? (
    <img className={styles.castPhoto} src={member.profileUrl} alt="" loading="lazy" onError={() => setFailed(true)} />
  ) : (
    <span className={`${styles.castPhoto} ${styles.castInitial}`} aria-hidden="true">
      {member.name[0]}
    </span>
  );
}

/** Figma의 작품 정보에 출연진을 요약하고 상세 목록은 더보기에서 확인한다. */
export function CastDetails({ cast }: { cast: CastMember[] }) {
  const [expanded, setExpanded] = useState(false);
  const summary = cast
    .slice(0, 4)
    .map((member) => (member.characterName ? `${member.name} (${member.characterName})` : member.name))
    .join(', ');
  const remaining = cast.length - 4;

  return (
    <>
      <div className={styles.castSummary}>
        <span>
          {summary}
          {remaining > 0 && ` 외 ${remaining}명`}
        </span>
        <button
          type="button"
          className={styles.castMore}
          aria-expanded={expanded}
          aria-controls="content-cast"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? '접기' : '더보기'}
        </button>
      </div>
      <div id="content-cast" hidden={!expanded}>
        {expanded && (
          <ul className={styles.castList} aria-label="출연진">
            {cast.slice(0, CAST_LIMIT).map((member) => (
              <li className={styles.castItem} key={member.personId}>
                <CastPhoto member={member} />
                <span className={styles.castText}>
                  <span className={styles.castName}>{member.name}</span>
                  {member.characterName && <span className={styles.castRole}>{member.characterName} 역</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/** Figma CONTENT-001 · 비슷한 콘텐츠 추천. 부가 구역이라 비어 있거나 실패하면 구역만 숨긴다 */
export function SimilarSection({ contentId }: { contentId: string }) {
  const similar = useQuery(similarContentsQuery(contentId));
  const catalogs = useQuery(catalogsQuery);
  const items = similar.data ?? [];
  if (items.length === 0) return null;
  return (
    <section className={styles.related} aria-labelledby="similar-title">
      <h2 id="similar-title" className={styles.sectionTitle}>
        비슷한 콘텐츠 추천
      </h2>
      <ul className={styles.similarList}>
        {items.map((item) => {
          const type = catalogs.data?.contentTypes.find((entry) => entry.contentTypeId === item.contentTypeId)?.name;
          // Figma 비슷한 콘텐츠: ‘예능 · 1회 32분’처럼 유형과 시간
          const meta = [type, item.runtimeMinutes ? runtimeLabel(item.runtimeMinutes) : null].filter(Boolean).join(' · ');
          return (
            <li key={item.contentId}>
              <Link className={styles.similarCard} to={`/contents/${item.contentId}`}>
                <Poster className={styles.similarPoster} src={item.posterUrl ?? undefined} alt="" />
                <span className={styles.workTitle}>{item.title}</span>
                {meta && <span className={styles.workMeta}>{meta}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
