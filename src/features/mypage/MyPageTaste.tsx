import { tasteAnalysis } from '@/mocks/previewData';
import styles from './MyPage.module.css';

/**
 * Figma MYPAGE-001 ‘취향 분석’ 카드(5345:26224). 왼쪽에 한 줄 분석, 오른쪽에 키워드 워드 클라우드, 장르 색 빛(로맨스: 레드).
 * 키워드 수집·분석 API가 없어(#116) 미리보기에서만 시연 데이터로 보여 준다
 */
export function MyPageTaste() {
  const { title, summary, keywords } = tasteAnalysis;
  return (
    <section className={styles.taste} aria-labelledby="taste-title">
      <span className={styles.tasteGlow} aria-hidden="true" />
      <div className={styles.tasteText}>
        <h2 id="taste-title" className={styles.tasteLabel}>
          취향 분석
        </h2>
        <strong className={styles.tasteTitle}>{title}</strong>
        <p className={styles.tasteSummary}>{summary}</p>
      </div>
      <ul className={styles.cloud} aria-label="취향 키워드">
        {keywords.map((keyword) => (
          <li
            key={keyword.word}
            className={styles.cloudWord}
            data-weight={keyword.weight}
            style={{ left: keyword.x, top: keyword.y }}
          >
            {keyword.word}
          </li>
        ))}
      </ul>
    </section>
  );
}
