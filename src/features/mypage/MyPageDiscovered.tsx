import { discoveredWorks } from '@/mocks/previewData';
import styles from './MyPage.module.css';

/** 활동 통계 시연 구역. 운영 빌드에는 들어가지 않는다 */
export function MyPageDiscovered() {
  return (
    <section className={styles.discovered} aria-labelledby="discovered-title">
      <div className={styles.sectionHeading}>
        <h2 id="discovered-title">내가 발견한 작품들</h2>
        <span>더보기</span>
      </div>
      <div className={styles.rankGrid}>
        {discoveredWorks.map(([title, meta, poster], index) => (
          <article className={styles.rankCard} key={`${title}-${poster}-${index}`}>
            <img src={`/assets/figma/home/${poster}`} alt="" />
            <h3>{title}</h3>
            <p>{meta}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
