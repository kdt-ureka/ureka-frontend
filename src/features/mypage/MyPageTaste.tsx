import { useEffect, useState, type CSSProperties } from 'react';
import { tasteAnalysis } from '@/mocks/previewData';
import { CLOUD_STEPS, GENRE_GLOW, canvasMeasure, layoutCloud } from './wordCloud';
import styles from './MyPage.module.css';

/**
 * Figma MYPAGE-001 ‘취향 분석’ 카드(5345:26224). 왼쪽에 한 줄 분석, 오른쪽에 키워드 워드 클라우드, 장르 색 빛(로맨스: 레드).
 * 키워드는 중요도에 따라 크기를 정해 자동으로 배치한다(wordCloud.ts). 키워드·분석 API가 없어(#116) 미리보기에서만 시연 데이터로 보여 준다
 */
export function MyPageTaste() {
  const { title, summary, keywords, genre } = tasteAnalysis;
  // 웹 글꼴이 늦게 오면 폭이 달라지므로 글꼴 준비 뒤에 한 번 더 잰다
  const [placed, setPlaced] = useState(() => layoutCloud(keywords, canvasMeasure()));
  useEffect(() => {
    let alive = true;
    void document.fonts?.ready.then(() => alive && setPlaced(layoutCloud(keywords, canvasMeasure())));
    return () => {
      alive = false;
    };
  }, [keywords]);
  const glow = GENRE_GLOW[genre];

  return (
    <section className={styles.taste} aria-labelledby="taste-title">
      {glow && <span className={styles.tasteGlow} style={{ background: glow }} aria-hidden="true" />}
      <div className={styles.tasteText}>
        <h2 id="taste-title" className={styles.tasteLabel}>
          취향 분석
        </h2>
        <strong className={styles.tasteTitle}>{title}</strong>
        <p className={styles.tasteSummary}>{summary}</p>
      </div>
      <ul className={styles.cloud} aria-label="취향 키워드">
        {placed.map((keyword) => {
          const step = CLOUD_STEPS[keyword.weight];
          const style: CSSProperties = {
            left: keyword.left,
            top: keyword.top,
            fontSize: `${step.size}px`,
            lineHeight: `${step.lineHeight}px`,
            fontWeight: step.bold ? 700 : 400,
            letterSpacing: `${step.tracking}em`,
          };
          return (
            <li key={keyword.word} className={styles.cloudWord} data-weight={keyword.weight} style={style}>
              {keyword.word}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
