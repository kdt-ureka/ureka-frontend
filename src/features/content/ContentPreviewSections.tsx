import styles from './ContentDetailPage.module.css';

/** Figma CONTENT-001의 회차 예시. 운영 빌드에는 들어가지 않는 시연 데이터다. 회차 길이는 작품 러닝타임과 헷갈려 뺐다 */
const EPISODES = [
  { title: '1회 · 을지로 노포에서 점심을', description: '40년 된 백반집 사장님이 들려주는 단골손님 이야기' },
  { title: '2회 · 망원시장 칼국수 한 그릇', description: '시장 상인들과 나누는 소소한 하루' },
  { title: '3회 · 부산 영도의 아침 국밥', description: '첫 배가 들어오는 시간, 국밥집의 하루' },
];

/** 회차와 유사 작품 시연 구역. 운영 빌드에는 들어가지 않는다 */
export function ContentPreviewSections() {
  return (
    <>
      <section className={styles.section} aria-labelledby="episodes-title">
        <h2 id="episodes-title" className={styles.sectionTitle}>
          회차
        </h2>
        <div className={styles.episodes}>
          {EPISODES.map((episode, index) => (
            <article className={styles.episode} key={episode.title}>
              <img src={`/assets/figma/content/thumb-${index + 1}.webp`} alt="" />
              <div className={styles.episodeText}>
                <h3 className={styles.episodeTitle}>{episode.title}</h3>
                <p className={styles.episodeDescription}>{episode.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className={styles.section} aria-labelledby="similar-title">
        <h2 id="similar-title" className={styles.sectionTitle}>
          비슷한 콘텐츠 추천
        </h2>
        <div className={styles.similarGrid}>
          {[1, 2, 3].map((item) => (
            <div className={styles.work} key={item}>
              <img src={`/assets/figma/content/poster-${item}.webp`} alt="추천 콘텐츠" />
              <p className={styles.workTitle}>동네 한 바퀴 식당</p>
              <p className={styles.workMeta}>예능 · 토크</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
