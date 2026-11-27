import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Poster } from '@/components/atoms/Poster';
import { activityQuery } from '@/features/auth/api';
import { cx } from '@/lib/cx';
import { discoveredWorks, initialCompleted, wishedWorks } from '@/mocks/previewData';
import styles from './MyPage.module.css';

type Kind = 'watched' | 'wished' | 'rated';
type Work = { title: string; meta: string; poster: string };

const fromList = (items: readonly (readonly [string, string, string])[]): Work[] =>
  items.map(([title, meta, poster]) => ({ title, meta, poster: `/assets/figma/home/${poster}` }));

/** 찜·평가 API가 없어 고정 시연 데이터를 쓴다(docs/temporary-decisions.md). 저장하지 않는다 */
const LISTS: Record<Kind, Work[]> = {
  watched: fromList(discoveredWorks),
  wished: fromList(wishedWorks),
  rated: initialCompleted.map(({ title, poster }) => ({ title, meta: '', poster })),
};

/**
 * Figma MYPAGE-001 ‘내가 발견한 작품들’(2426:42938). 활동 카드(본 작품·찜한 작품·평가 작품)를 누르면 아래 목록이 바뀐다.
 * 본 작품 수는 서버 기록(API-CHAT-001)을 쓴다
 */
export function MyPageActivity() {
  const activity = useQuery(activityQuery);
  const [kind, setKind] = useState<Kind>('watched');
  const cards: Array<{ key: Kind; label: string; count: number }> = [
    { key: 'watched', label: '본 작품', count: activity.data?.watchedCount ?? 0 },
    { key: 'wished', label: '찜한 작품', count: LISTS.wished.length },
    { key: 'rated', label: '평가 작품', count: LISTS.rated.length },
  ];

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
          {LISTS[kind].slice(0, 5).map((work, index) => (
            <article className={styles.rankCard} key={`${work.title}-${index}`}>
              <Poster src={work.poster} alt="" className={styles.rankPoster} />
              <h3>{work.title}</h3>
              {work.meta && <p>{work.meta}</p>}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
