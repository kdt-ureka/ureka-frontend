import { useQuery } from '@tanstack/react-query';
import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { TopContent } from '@/app/api/contract';
import { IconButton } from '@/components/atoms/IconButton';
import { Poster } from '@/components/atoms/Poster';
import { catalogsQuery } from '@/features/persona/api';
import { topContentsQuery } from './api';
import styles from './HomePage.module.css';

const TOP_TEN_PAGE_SIZE = 5;

function TopTenCard({ item, meta }: { item: TopContent; meta: string }) {
  const { contentId, title, posterUrl } = item.content;
  return (
    <Link className={styles.topLink} to={`/contents/${contentId}`}>
      <article className={styles.topCard}>
        <div className={styles.posterWrap}>
          <Poster className={styles.topPoster} src={posterUrl ?? undefined} alt="" />
          <span className={styles.rank}>{item.rank}</span>
        </div>
        <div className={styles.topInfo}>
          <h3 className={styles.topTitle}>{title}</h3>
          {meta && <p className={styles.topMeta}>{meta}</p>}
        </div>
      </article>
    </Link>
  );
}

/** Figma HOME-002 · Top 10. 실제 인기 작품을 보여 준다. 부가 구역이라 비어 있거나 실패하면 구역만 숨긴다 */
export function HomeTopTen() {
  const top = useQuery(topContentsQuery);
  const catalogs = useQuery(catalogsQuery);
  const [page, setPage] = useState(0);
  const items = top.data ?? [];
  if (items.length === 0) return null;
  const pageCount = Math.ceil(items.length / TOP_TEN_PAGE_SIZE);
  const metaOf = ({ content }: TopContent) =>
    [catalogs.data?.contentTypes.find((type) => type.contentTypeId === content.contentTypeId)?.name, content.releaseYear]
      .filter(Boolean)
      .join(' · ');

  return (
    <section className={styles.section} aria-labelledby="top-ten-title">
      <header className={styles.sectionHeader}>
        <h2 id="top-ten-title" className={styles.sectionTitle}>
          Top 10
        </h2>
        <p className={styles.sectionLead}>지금 가장 HOT한 인기작들을 만나보세요!</p>
      </header>
      <div className={styles.topCarousel} role="group" aria-label="인기 작품 Top 10">
        <div className={styles.topViewport}>
          <ol className={styles.topTrack} style={{ '--top-page': page } as CSSProperties}>
            {items.map((item) => (
              <li className={styles.topItem} key={item.content.contentId}>
                <TopTenCard item={item} meta={metaOf(item)} />
              </li>
            ))}
          </ol>
        </div>
        <IconButton
          className={`${styles.carouselButton} ${styles.carouselPrevious}`}
          icon="chevron-left"
          label="Top 10 이전 작품"
          variant="secondary"
          size="l"
          disabled={page === 0}
          onClick={() => setPage((current) => Math.max(0, current - 1))}
        />
        <IconButton
          className={`${styles.carouselButton} ${styles.carouselNext}`}
          icon="chevron-right"
          label="Top 10 다음 작품"
          variant="secondary"
          size="l"
          disabled={page >= pageCount - 1}
          onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
        />
      </div>
    </section>
  );
}
