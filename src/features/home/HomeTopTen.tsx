import { useQueries, useQuery } from '@tanstack/react-query';
import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { ContentDetail } from '@/app/api/contract';
import { Icon } from '@/components/atoms/Icon';
import { IconButton } from '@/components/atoms/IconButton';
import { Poster } from '@/components/atoms/Poster';
import { catalogsQuery } from '@/features/persona/api';
import { cx } from '@/lib/cx';
import { featuredWorkQuery } from './api';
import styles from './HomePage.module.css';

const FEATURED_TITLES = [
  '100일의 거짓말',
  '욕망의 덫',
  '라이어',
  '사랑이 온다',
  '굿 파트너',
  '직장인들',
  '푸른길',
  '재혼 황후',
  '가족관계증명서',
  '대리 수능',
];
const COLLECTION_TAGS = ['요즘이거봐야함', '12월 1주 화제작'];
const PAGE_SIZE = 5;

interface TopTenCardProps {
  title: string;
  rank: number;
  content?: ContentDetail | null;
  contentType?: string;
  pending: boolean;
  unavailable: boolean;
  saved: boolean;
  onSave: () => void;
}

function TopTenCard({ title, rank, content, contentType, pending, unavailable, saved, onSave }: TopTenCardProps) {
  const presentation = (
    <>
      <div className={styles.posterWrap}>
        <Poster className={styles.topPoster} src={content?.posterUrl ?? undefined} alt="" />
        <span className={styles.rank}>{rank}</span>
      </div>
      <h3 className={styles.topTitle}>{title}</h3>
    </>
  );

  const meta = content
    ? [contentType, content.releaseYear].filter(Boolean).join(' · ')
    : pending
      ? '작품 확인 중'
      : unavailable
        ? '상세를 확인할 수 없어요'
        : '상세 정보 준비 중';

  return (
    <article className={styles.topCard}>
      {content ? (
        <Link className={styles.topLink} to={`/contents/${encodeURIComponent(content.contentId)}`}>
          {presentation}
        </Link>
      ) : (
        <div className={styles.topLink}>{presentation}</div>
      )}
      <button className={styles.topSave} type="button" aria-label={`${title} 찜`} aria-pressed={saved} onClick={onSave}>
        <Icon name="heart" size="s" />
      </button>
      {meta && <p className={styles.topMeta}>{meta}</p>}
    </article>
  );
}

export function HomeTopTen() {
  const works = useQueries({ queries: FEATURED_TITLES.map(featuredWorkQuery) });
  const catalogs = useQuery(catalogsQuery);
  const [page, setPage] = useState(0);
  const [savedTitles, setSavedTitles] = useState<ReadonlySet<string>>(() => new Set());
  const lastPage = Math.ceil(FEATURED_TITLES.length / PAGE_SIZE) - 1;

  function toggleSaved(title: string) {
    setSavedTitles((current) => {
      const next = new Set(current);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });
  }

  return (
    <section className={cx(styles.section, styles.featuredSection)} aria-labelledby="top-ten-title">
      <header className={styles.featuredHeader}>
        <h2 id="top-ten-title" className={styles.sectionTitle}>
          너 그거 봤어? 지금 화제작 Top 10
        </h2>
        <ul className={styles.collectionTags} aria-label="컬렉션 태그">
          {COLLECTION_TAGS.map((tag) => (
            <li key={tag}># {tag}</li>
          ))}
        </ul>
      </header>
      <div className={styles.topCarousel} role="group" aria-label="화제작 Top 10 작품 목록">
        <div className={styles.topViewport}>
          <ol className={styles.topTrack} style={{ '--top-page': page } as CSSProperties}>
            {FEATURED_TITLES.map((title, index) => (
              <li className={styles.topItem} key={title}>
                <TopTenCard
                  title={title}
                  rank={index + 1}
                  content={works[index].data}
                  contentType={catalogs.data?.contentTypes.find((type) => type.contentTypeId === works[index].data?.contentTypeId)?.name}
                  pending={works[index].isPending}
                  unavailable={works[index].isError}
                  saved={savedTitles.has(title)}
                  onSave={() => toggleSaved(title)}
                />
              </li>
            ))}
          </ol>
        </div>
        <IconButton
          className={cx(styles.carouselButton, styles.carouselPrevious)}
          icon="chevron-left"
          label="Top 10 이전 작품"
          variant="secondary"
          size="l"
          disabled={page === 0}
          onClick={() => setPage((current) => Math.max(0, current - 1))}
        />
        <IconButton
          className={cx(styles.carouselButton, styles.carouselNext)}
          icon="chevron-right"
          label="Top 10 다음 작품"
          variant="secondary"
          size="l"
          disabled={page >= lastPage}
          onClick={() => setPage((current) => Math.min(lastPage, current + 1))}
        />
      </div>
    </section>
  );
}
