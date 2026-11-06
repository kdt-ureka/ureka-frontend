import forms from '@/features/shared/forms.module.css';
import styles from './ContentDetailPage.module.css';

/** 회차와 유사 작품 시연 구역. 운영 빌드에는 들어가지 않는다 */
export function ContentPreviewSections() {
  return (
    <>
      <section className={styles.episodes} aria-labelledby="episodes-title">
        <h2 id="episodes-title" className={forms.sectionTitle}>
          회차
        </h2>
        {[1, 2, 3].map((episode) => (
          <article className={styles.episode} key={episode}>
            <img src={`/assets/figma/content/thumb-${episode}.webp`} alt="" />
            <div>
              <strong>{episode}회 · 오늘도 재미있는 이야기</strong>
              <p>작품의 주요 장면을 미리 확인해 보세요.</p>
            </div>
          </article>
        ))}
      </section>
      <section className={styles.similar} aria-labelledby="similar-title">
        <h2 id="similar-title" className={forms.sectionTitle}>
          비슷한 콘텐츠 추천
        </h2>
        <div className={styles.similarGrid}>
          {[1, 2, 3].map((item) => (
            <img key={item} src={`/assets/figma/content/poster-${item}.webp`} alt="추천 콘텐츠" />
          ))}
        </div>
      </section>
    </>
  );
}
