import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useRatedList, useWatchedList, useWishedList, type ActivityWork } from '@/app/activity';
import { Poster } from '@/components/atoms/Poster';
import { activityQuery } from '@/features/auth/api';
import { cx } from '@/lib/cx';
import styles from './MyPage.module.css';

type Kind = 'watched' | 'wished' | 'rated';

/** Figma 목록은 5편. 더보기는 평가 탭이나 전체 목록으로 넘긴다 */
const LIMIT = 5;

const EMPTY: Record<Kind, string> = {
  watched: '보러 가기를 누른 작품이 여기에 모여요.',
  wished: '작품 상세에서 찜한 작품이 여기에 모여요.',
  rated: '별점을 남긴 작품이 여기에 모여요.',
};

function WorkCard({ work }: { work: ActivityWork }) {
  return (
    <Link className={styles.rankCard} to={`/contents/${encodeURIComponent(work.contentId)}`}>
      <Poster src={work.posterUrl ?? undefined} alt="" className={styles.rankPoster} />
      <h3>{work.title}</h3>
      {work.releaseYear !== null && <p>{work.releaseYear}</p>}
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
        {kind === 'rated' && items.length > 0 && (
          <Link className={styles.more} to="/evaluation">
            더보기
          </Link>
        )}
        {items.length === 0 ? (
          <p className={styles.emptyList}>{EMPTY[kind]}</p>
        ) : (
          <div className={styles.rankGrid}>
            {items.slice(0, LIMIT).map((work) => (
              <WorkCard key={work.contentId} work={work} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
