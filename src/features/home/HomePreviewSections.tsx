import { useState } from 'react';
import { Link } from 'react-router-dom';
import { editors, figmaTopTen, mockTopTenByOtt, ottTabs, type TopTenItem } from '@/mocks/previewData';
import styles from './HomePage.module.css';

const topTenByOtt = Object.fromEntries(
  ottTabs.map((ott) => {
    const featured = mockTopTenByOtt[ott.id];
    const fallback = figmaTopTen.filter((item) => item.title !== featured.title);
    return [ott.id, [featured, ...fallback]];
  }),
) as Record<(typeof ottTabs)[number]['id'], TopTenItem[]>;

const TOP_TEN_PAGE_SIZE = 5;

/** 이후 버전 기능의 시연용 구역. 운영 빌드에는 들어가지 않는다 */
export function HomePreviewSections() {
  const [editorMessage, setEditorMessage] = useState<string | null>(null);
  const [selectedEditor, setSelectedEditor] = useState(0);
  const [selectedOtt, setSelectedOtt] = useState<(typeof ottTabs)[number]['id']>('netflix');
  const [topTenPage, setTopTenPage] = useState(0);
  const topTen = topTenByOtt[selectedOtt];
  const pageCount = Math.ceil(topTen.length / TOP_TEN_PAGE_SIZE);
  const visibleTopTen = topTen.slice(topTenPage * TOP_TEN_PAGE_SIZE, (topTenPage + 1) * TOP_TEN_PAGE_SIZE);

  const renderTopTenCard = (item: TopTenItem, index: number) => {
    const card = (
      <article className={styles.topCard}>
        <div className={styles.posterWrap}>
          <img src={`/assets/figma/home/${item.poster}`} alt="" />
          <span>{index + 1}</span>
        </div>
        <h3>{item.title}</h3>
        <p>{item.meta}</p>
      </article>
    );

    if (!item.contentId) return card;
    return (
      <Link className={styles.topLink} to={`/contents/${item.contentId}`}>
        {card}
      </Link>
    );
  };

  return (
    <>
      <section className={styles.section} aria-labelledby="editor-title">
        <h2 id="editor-title">에디터의 모먼트</h2>
        <p className={styles.sectionLead}>유레카의 에디터들이 선별한 상황별 큐레이션을 만나보세요!</p>
        <div className={styles.editorGrid}>
          {editors.map((editor, index) => (
            <button
              type="button"
              className={`${styles.editorCard} ${selectedEditor === index ? styles.editorSelected : ''}`}
              aria-pressed={selectedEditor === index}
              onClick={() => {
                setSelectedEditor(index);
                setEditorMessage(`${editor.title} 큐레이션은 준비 중입니다.`);
              }}
              key={editor.title}
            >
              <div className={styles.tags}>
                {editor.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
              <h3>{editor.title}</h3>
              <p>{editor.editor}</p>
              <span className={styles.more}>{editor.count}편 보기 ›</span>
            </button>
          ))}
        </div>
        {editorMessage && (
          <p className={styles.editorStatus} role="status">
            {editorMessage}
          </p>
        )}
      </section>

      <section className={styles.section} aria-labelledby="top-ten-title">
        <h2 id="top-ten-title">Top 10</h2>
        <p className={styles.sectionLead}>OTT 플랫폼 별 가장 HOT한 인기작들을 만나보세요!</p>
        <div className={styles.ottTabs} role="tablist" aria-label="OTT 플랫폼">
          {ottTabs.map((ott) => (
            <button
              type="button"
              role="tab"
              aria-selected={selectedOtt === ott.id}
              className={selectedOtt === ott.id ? styles.ottActive : ''}
              key={ott.id}
              onClick={() => {
                setSelectedOtt(ott.id);
                setTopTenPage(0);
              }}
            >
              {ott.label}
            </button>
          ))}
        </div>
        <div className={styles.topCarousel} aria-label={`${ottTabs.find((ott) => ott.id === selectedOtt)?.label} Top 10`}>
          <button
            type="button"
            className={`${styles.carouselButton} ${styles.carouselPrevious}`}
            aria-label="Top 10 이전 작품"
            disabled={topTenPage === 0}
            onClick={() => setTopTenPage((page) => Math.max(0, page - 1))}
          >
            ‹
          </button>
          <div className={styles.topViewport}>
            <div className={styles.topGrid}>
              {visibleTopTen.map((item, index) => (
                <div className={styles.topGridItem} key={`${item.title}-${item.contentId ?? 'figma'}`}>
                  {renderTopTenCard(item, topTenPage * TOP_TEN_PAGE_SIZE + index)}
                </div>
              ))}
            </div>
          </div>
          <button
            type="button"
            className={`${styles.carouselButton} ${styles.carouselNext}`}
            aria-label="Top 10 다음 작품"
            disabled={topTenPage >= pageCount - 1}
            onClick={() => setTopTenPage((page) => Math.min(pageCount - 1, page + 1))}
          >
            ›
          </button>
        </div>
      </section>
    </>
  );
}
