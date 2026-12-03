import { useQueries, useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import type { ContentDetail } from '@/app/api/contract';
import { SYMBOL, SYMBOL_VIEWBOX } from '@/components/atoms/BrandLogo/logoPaths';
import { Icon } from '@/components/atoms/Icon';
import { IconButton } from '@/components/atoms/IconButton';
import { Poster } from '@/components/atoms/Poster';
import { catalogsQuery } from '@/features/persona/api';
import { cx } from '@/lib/cx';
import { featuredWorkQuery } from './api';
import { homeCollections, type HomeCollection } from './collections';
import styles from './HomePage.module.css';

const PAGE_SIZE = 5;

interface TopTenCardProps {
  title: string;
  rank: number;
  content?: ContentDetail | null;
  artworkSrc: string;
  contentType?: string;
  situation?: string;
  pending: boolean;
  unavailable: boolean;
  saved: boolean;
  onSave: () => void;
}

function TopTenCard({ title, rank, content, artworkSrc, contentType, situation, pending, unavailable, saved, onSave }: TopTenCardProps) {
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);

  function moveTooltip(event: PointerEvent<HTMLDivElement>) {
    const tooltip = tooltipRef.current;
    if (!tooltip || event.pointerType === 'touch') return;

    const poster = event.currentTarget.getBoundingClientRect();
    const offset = 12;
    const padding = 8;
    const x = event.clientX - poster.left;
    const y = event.clientY - poster.top;
    const { width, height } = tooltip.getBoundingClientRect();
    const right = poster.width - width - padding;
    const bottom = poster.height - height - padding;

    setPosition({
      x: Math.max(padding, Math.min(x + offset <= right ? x + offset : x - width - offset, right)),
      y: Math.max(padding, Math.min(y + offset <= bottom ? y + offset : y - height - offset, bottom)),
    });
  }

  const presentation = (
    <>
      <div
        className={styles.posterWrap}
        onPointerEnter={situation ? moveTooltip : undefined}
        onPointerMove={situation ? moveTooltip : undefined}
        onPointerLeave={situation ? () => setPosition(null) : undefined}
      >
        <Poster className={styles.topPoster} src={content?.posterUrl ?? undefined} fallbackSrc={artworkSrc} alt="" />
        <span className={styles.rank}>{rank}</span>
        {situation && (
          <div
            ref={tooltipRef}
            role="tooltip"
            className={styles.posterSituation}
            data-visible={position !== null}
            style={position ? { left: position.x, top: position.y } : undefined}
          >
            <svg width={16} height={16} viewBox={SYMBOL_VIEWBOX} aria-hidden="true" focusable="false">
              <path d={SYMBOL} fill="var(--color-brand-primary)" />
            </svg>
            <span>{situation} 보기 좋아요</span>
          </div>
        )}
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

function CollectionRow({
  collection,
  eager,
  savedTitles,
  onSave,
}: {
  collection: HomeCollection;
  eager: boolean;
  savedTitles: ReadonlySet<string>;
  onSave: (title: string) => void;
}) {
  const element = useRef<HTMLElement>(null);
  const [enabled, setEnabled] = useState(eager);
  const works = useQueries({ queries: collection.titles.map((title) => ({ ...featuredWorkQuery(title), enabled })) });
  const lastPage = Math.ceil(collection.titles.length / PAGE_SIZE) - 1;
  const headingId = collection.id + '-title';

  useEffect(() => {
    const section = element.current;
    if (enabled || !section) return;
    if (typeof IntersectionObserver !== 'function') {
      setEnabled(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setEnabled(true);
      },
      { rootMargin: '240px' },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [enabled]);
  const catalogs = useQuery(catalogsQuery);
  const [page, setPage] = useState(0);
  return (
    <section className={cx(styles.section, styles.featuredSection)} aria-labelledby={headingId} ref={element}>
      <header className={styles.featuredHeader}>
        <h2 id={headingId} className={styles.sectionTitle}>
          {collection.title}
        </h2>
        <ul className={styles.collectionTags} aria-label="컬렉션 태그">
          {collection.tags.map((tag) => (
            <li key={tag}># {tag}</li>
          ))}
        </ul>
      </header>
      <div
        className={styles.topCarousel}
        role="group"
        aria-label={collection.id === 'top-ten' ? '화제작 Top 10 작품 목록' : `${collection.title} 작품 목록`}
      >
        <div className={styles.topViewport}>
          <ol className={styles.topTrack} style={{ '--top-page': page } as CSSProperties}>
            {collection.titles.map((title, index) => (
              <li className={styles.topItem} key={title}>
                <TopTenCard
                  title={title}
                  rank={index + 1}
                  artworkSrc={`/assets/figma/home/collections/${collection.id}-${index + 1}.webp`}
                  content={works[index].data}
                  contentType={catalogs.data?.contentTypes.find((type) => type.contentTypeId === works[index].data?.contentTypeId)?.name}
                  situation={collection.previewSituations?.[title]}
                  pending={works[index].isPending}
                  unavailable={works[index].isError}
                  saved={savedTitles.has(title)}
                  onSave={() => onSave(title)}
                />
              </li>
            ))}
          </ol>
        </div>
        <IconButton
          className={cx(styles.carouselButton, styles.carouselPrevious)}
          icon="chevron-left"
          label={collection.id === 'top-ten' ? 'Top 10 이전 작품' : `${collection.title} 이전 작품`}
          variant="secondary"
          size="l"
          disabled={page === 0}
          onClick={() => setPage((current) => Math.max(0, current - 1))}
        />
        <IconButton
          className={cx(styles.carouselButton, styles.carouselNext)}
          icon="chevron-right"
          label={collection.id === 'top-ten' ? 'Top 10 다음 작품' : `${collection.title} 다음 작품`}
          variant="secondary"
          size="l"
          disabled={page >= lastPage}
          onClick={() => setPage((current) => Math.min(lastPage, current + 1))}
        />
      </div>
    </section>
  );
}

export function HomeTopTen() {
  const [savedTitles, setSavedTitles] = useState<ReadonlySet<string>>(() => new Set());

  function toggleSaved(title: string) {
    setSavedTitles((current) => {
      const next = new Set(current);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });
  }

  return (
    <>
      {homeCollections.map((collection, index) => (
        <CollectionRow key={collection.id} collection={collection} eager={index === 0} savedTitles={savedTitles} onSave={toggleSaved} />
      ))}
    </>
  );
}
