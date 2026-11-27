import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useRatedList, useWatchedList, useWishedList, type ActivityWork } from '@/app/activity';
import { Poster } from '@/components/atoms/Poster';
import { activityQuery } from '@/features/auth/api';
import { catalogsQuery } from '@/features/persona/api';
import { cx } from '@/lib/cx';
import styles from './MyPage.module.css';

type Kind = 'watched' | 'wished' | 'rated';

/** Figma 목록은 5편 */
const LIMIT = 5;


/** Figma 카드 아래 글자 ‘영화 · 2019’ = 작품 분류 · 공개 연도 */
function WorkCard({ work }: { work: ActivityWork }) {
  const catalogs = useQuery(catalogsQuery);
  const type = catalogs.data?.contentTypes.find((item) => item.contentTypeId === work.contentTypeId)?.name;
  const meta = [type, work.releaseYear].filter(Boolean).join(' · ');
  return (
    <Link className={styles.rankCard} to={`/contents/${encodeURIComponent(work.contentId)}`}>
      <Poster src={work.posterUrl ?? undefined} alt="" className={styles.rankPoster} />
      <h3>{work.title}</h3>
      {meta && <p>{meta}</p>}
    </Link>
  );
}

/**
 * Figma MYPAGE-001 ‘내가 발견한 작품들’. 활동 카드(본 작품·찜한 작품·평가 작품)를 누르면 아래 목록이 바뀐다.
 * 본 작품 수는 서버 기록(보러 가기 클릭)을 쓰고, 목록과 찜·평가는 API가 없어 이 브라우저의 기록을 쓴다(MYPAGE-004)
 */
export function MyPageActivity() {
  const activity = useQuery(activityQuery);
  const lists: Record<Kind, ActivityWork[]> = { watched: useWatchedList(), wished: useWishedList(), rated: useRatedList() };
  const [kind, setKind] = useState<Kind>('watched');
  const cards: Array<{ key: Kind; label: string; count: number }> = [
    { key: 'watched', label: '본 작품', count: activity.data?.watchedCount ?? lists.watched.length },
    { key: 'wished', label: '찜한 작품', count: lists.wished.length },
    { key: 'rated', label: '평가 작품', count: lists.rated.length },
  ];
  const items = lists[kind];

  return (
    <section className={styles.discovered} aria-labelledby="discovered-title">
      <h2 id="discovered-title" className={styles.panelTitle}>
        내가 발견한 작품들
      </h2>
      <div className={styles.stats} role="group" aria-label="활동 통계">
        {cards.map((card) => (
          <button
            key={card.key}
            type="button"
            className={cx(styles.statCard, kind === card.key && styles.statCardActive)}
            aria-pressed={kind === card.key}
            onClick={() => setKind(card.key)}
          >
            <strong>{card.count}</strong>
            <span>{card.label}</span>
          </button>
        ))}
      </div>
      <div className={styles.rankPanel}>
        <span className={styles.more}>더보기</span>
        <div className={styles.rankGrid}>
          {items.slice(0, LIMIT).map((work) => (
            <WorkCard key={work.contentId} work={work} />
          ))}
        </div>
      </div>
    </section>
  );
}
