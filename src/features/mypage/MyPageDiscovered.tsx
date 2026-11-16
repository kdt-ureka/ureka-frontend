import type { ReactNode } from 'react';
import { Poster } from '@/components/atoms/Poster';
import { discoveredWorks } from '@/mocks/previewData';
import styles from './MyPage.module.css';

/** 활동 통계 시연 구역. 운영 빌드에는 들어가지 않는다. Figma 순서대로 제목 → 활동 카드(summary) → 작품 목록 */
export function MyPageDiscovered({ summary }: { summary?: ReactNode }) {
  return (
    <section className={styles.discovered} aria-labelledby="discovered-title">
      <h2 id="discovered-title" className={styles.panelTitle}>
        내가 발견한 작품들
      </h2>
      {summary}
      <div className={styles.rankPanel}>
        <span className={styles.more}>더보기</span>
        <div className={styles.rankGrid}>
          {discoveredWorks.map(([title, meta, poster], index) => (
            <article className={styles.rankCard} key={`${title}-${poster}-${index}`}>
              <Poster src={`/assets/figma/home/${poster}`} alt="" className={styles.rankPoster} />
              <h3>{title}</h3>
              <p>{meta}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
