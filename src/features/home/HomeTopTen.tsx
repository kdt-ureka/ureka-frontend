import { useQueries, useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import type { ContentDetail } from '@/app/api/contract';
import { Icon } from '@/components/atoms/Icon';
import { IconButton } from '@/components/atoms/IconButton';
import { Poster } from '@/components/atoms/Poster';
import { catalogsQuery } from '@/features/persona/api';
import { cx } from '@/lib/cx';
import { featuredWorkQuery } from './api';
import { homeCollections, type HomeCollection } from './collections';
import styles from './HomePage.module.css';

const PAGE_SIZE = 5;
const DRAG_START_PX = 8;
const DRAG_PAGE_PX = 48;

interface CarouselDrag {
  pointerId: number;
  clientX: number;
  scrollLeft: number;
  nativeScroll: boolean;
  moved: boolean;
}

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
  const tooltipSize = useRef({ width: 0, height: 0 });

  useEffect(() => {
    const tooltip = tooltipRef.current;
    if (!tooltip) return;
    function hideOnScroll() {
      tooltip?.removeAttribute('data-visible');
    }
    window.addEventListener('scroll', hideOnScroll, true);
    window.addEventListener('resize', hideOnScroll);
    return () => {
      window.removeEventListener('scroll', hideOnScroll, true);
      window.removeEventListener('resize', hideOnScroll);
    };
  }, [situation]);

  function hideTooltip() {
    tooltipRef.current?.removeAttribute('data-visible');
  }

  function moveTooltip(event: PointerEvent<HTMLDivElement>) {
    const tooltip = tooltipRef.current;
    if (!tooltip || event.pointerType === 'touch') return;
    if (event.buttons) {
      hideTooltip();
      return;
    }

    if (!tooltip.hasAttribute('data-visible')) {
      const { width, height } = tooltip.getBoundingClientRect();
      tooltipSize.current = { width, height };
    }
    const { width, height } = tooltipSize.current;
    const offset = 12;
    const viewportPadding = 8;
    const x = Math.max(viewportPadding, Math.min(event.clientX + offset, document.documentElement.clientWidth - width - viewportPadding));
    const y = Math.max(viewportPadding, Math.min(event.clientY + offset, document.documentElement.clientHeight - height - viewportPadding));
    tooltip.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    tooltip.setAttribute('data-visible', '');
  }

  const presentation = (
    <>
      <div
        className={styles.posterWrap}
        onPointerEnter={situation ? moveTooltip : undefined}
        onPointerMove={situation ? moveTooltip : undefined}
        onPointerLeave={situation ? hideTooltip : undefined}
        onPointerCancel={situation ? hideTooltip : undefined}
      >
        <Poster className={styles.topPoster} src={content?.posterUrl ?? undefined} fallbackSrc={artworkSrc} alt="" />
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
      {situation &&
        createPortal(
          <div ref={tooltipRef} role="tooltip" className={styles.posterSituation}>
            <img src="/assets/figma/home/poster-situation-symbol.svg" alt="" width={14} height={13} />
            <span>{situation} 보기 좋아요</span>
          </div>,
          document.body,
        )}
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
  const drag = useRef<CarouselDrag | null>(null);
  const suppressClick = useRef(false);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    suppressClick.current = false;
    const viewport = event.currentTarget;
    drag.current = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      scrollLeft: viewport.scrollLeft,
      nativeScroll: window.getComputedStyle(viewport).overflowX === 'auto',
      moved: false,
    };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const offset = event.clientX - current.clientX;
    const viewport = event.currentTarget;
    if (!current.moved) {
      if (Math.abs(offset) < DRAG_START_PX) return;
      current.moved = true;
      suppressClick.current = true;
      viewport.setPointerCapture(event.pointerId);
      viewport.setAttribute('data-dragging', '');
    }
    if (current.nativeScroll) {
      viewport.scrollLeft = current.scrollLeft - offset;
      return;
    }
    const atEdge = (page === 0 && offset > 0) || (page === lastPage && offset < 0);
    viewport.style.setProperty('--top-drag', `${atEdge ? offset * 0.15 : offset}px`);
  }

  function endDrag(event: PointerEvent<HTMLDivElement>, commit: boolean) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const viewport = event.currentTarget;
    drag.current = null;
    viewport.removeAttribute('data-dragging');
    viewport.style.removeProperty('--top-drag');
    if (!current.moved || current.nativeScroll || !commit) return;
    const offset = event.clientX - current.clientX;
    if (Math.abs(offset) >= DRAG_PAGE_PX) {
      setPage((value) => Math.max(0, Math.min(lastPage, value + (offset < 0 ? 1 : -1))));
    }
  }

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
        data-previous={page > 0 || undefined}
        data-next={page < lastPage || undefined}
        role="group"
        aria-label={collection.id === 'top-ten' ? '화제작 Top 10 작품 목록' : `${collection.title} 작품 목록`}
      >
        <div
          className={styles.topViewport}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={(event) => endDrag(event, true)}
          onPointerCancel={(event) => endDrag(event, false)}
          onLostPointerCapture={(event) => endDrag(event, false)}
          onPointerLeave={(event) => {
            if (!drag.current?.moved) endDrag(event, false);
          }}
          onDragStart={(event) => event.preventDefault()}
          onClickCapture={(event) => {
            if (event.detail > 0 && suppressClick.current) {
              event.preventDefault();
              event.stopPropagation();
              suppressClick.current = false;
            }
          }}
        >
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
