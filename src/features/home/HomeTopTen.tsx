import { useQueries, useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import type { ContentDetail } from '@/app/api/contract';
import { Icon } from '@/components/atoms/Icon';
import { IconButton } from '@/components/atoms/IconButton';
import { Poster } from '@/components/atoms/Poster';
import { isRestrictedRating } from '@/features/content/labels';
import { catalogsQuery } from '@/features/persona/api';
import { cx } from '@/lib/cx';
import { featuredWorkQuery } from './api';
import { homeCollections, type HomeCollection } from './collections';
import styles from './HomePage.module.css';

const PAGE_SIZE = 5;
const DRAG_START_PX = 8;

interface CarouselDrag {
  pointerId: number;
  clientX: number;
  scrollLeft: number;
  moved: boolean;
}

interface TopTenCardProps {
  title: string;
  rank: number;
  content?: ContentDetail | null;
  artworkSrc?: string;
  contentType?: string;
  fallbackSituation?: string;
  pending: boolean;
  unavailable: boolean;
  saved: boolean;
  onSave: () => void;
}

function TopTenCard({
  title,
  rank,
  content,
  artworkSrc,
  contentType,
  fallbackSituation,
  pending,
  unavailable,
  saved,
  onSave,
}: TopTenCardProps) {
  const situations = content?.situations;
  const situation = situations == null ? fallbackSituation : situations.find((sentence) => sentence.trim())?.trim();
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
        <Link className={styles.topLink} to={`/contents/${encodeURIComponent(content.contentId)}`} draggable={false}>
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
  const works = useQueries({
    queries: collection.titles.map((title) => ({ ...featuredWorkQuery(title, collection.releaseYears?.[title]), enabled })),
  });
  const headingId = collection.id + '-title';
  const isTopTen = collection.id === 'top-ten';
  const cards = collection.titles
    .map((title, index) => {
      const slot = collection.artworkSlots ? collection.artworkSlots[title] : index + 1;
      const artworkSrc = slot ? `/assets/figma/home/collections/${collection.id}-${slot}.webp` : undefined;
      return { title, artworkSrc, work: works[index] };
    })
    .filter(({ work }) => !isTopTen || !isRestrictedRating(work.data?.certification));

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
  const viewport = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ previous: false, next: true });
  const drag = useRef<CarouselDrag | null>(null);
  const suppressClick = useRef(false);

  const syncEdges = useCallback((element: HTMLDivElement) => {
    const previous = element.scrollLeft > 1;
    const next = element.scrollWidth - element.clientWidth - element.scrollLeft > 1;
    setEdges((current) => (current.previous === previous && current.next === next ? current : { previous, next }));
  }, []);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const update = () => syncEdges(element);
    update();
    if (typeof ResizeObserver !== 'function') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [syncEdges, cards.length]);

  function scrollPage(direction: number) {
    const element = viewport.current;
    if (!element) return;
    const first = element.querySelector('li');
    const second = first?.nextElementSibling;
    if (!first || !second) return;
    const itemStride = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    element.scrollBy({
      left: direction * PAGE_SIZE * itemStride,
      behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    const element = event.currentTarget;
    if (event.pointerType !== 'mouse') {
      element.removeAttribute('data-mouse-scroll');
      return;
    }
    if (event.button !== 0) return;
    suppressClick.current = false;
    drag.current = { pointerId: event.pointerId, clientX: event.clientX, scrollLeft: element.scrollLeft, moved: false };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const offset = event.clientX - current.clientX;
    const element = event.currentTarget;
    if (!current.moved) {
      if (Math.abs(offset) < DRAG_START_PX) return;
      current.moved = true;
      suppressClick.current = true;
      element.setPointerCapture(event.pointerId);
      element.setAttribute('data-dragging', '');
      element.setAttribute('data-mouse-scroll', '');
    }
    element.scrollLeft = current.scrollLeft - offset;
  }

  function endDrag(event: PointerEvent<HTMLDivElement>, commit: boolean) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const element = event.currentTarget;
    if (current.moved && commit) element.scrollLeft = current.scrollLeft + current.clientX - event.clientX;
    drag.current = null;
    element.removeAttribute('data-dragging');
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
        data-previous={edges.previous || undefined}
        data-next={edges.next || undefined}
        role="group"
        aria-label={collection.id === 'top-ten' ? '화제작 Top 10 작품 목록' : `${collection.title} 작품 목록`}
      >
        <div
          className={styles.topViewport}
          ref={viewport}
          onScroll={(event) => syncEdges(event.currentTarget)}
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
          {isTopTen && cards.length === 0 && (
            <p className={styles.topMeta} role="status">
              표시할 화제작이 없어요.
            </p>
          )}
          <ol className={styles.topTrack}>
            {cards.map(({ title, artworkSrc, work }, rankIndex) => (
              <li className={styles.topItem} key={title}>
                <TopTenCard
                  title={title}
                  rank={rankIndex + 1}
                  artworkSrc={artworkSrc}
                  content={work.data}
                  contentType={catalogs.data?.contentTypes.find((type) => type.contentTypeId === work.data?.contentTypeId)?.name}
                  fallbackSituation={collection.previewSituations?.[title]}
                  pending={work.isPending}
                  unavailable={work.isError}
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
          disabled={!edges.previous}
          onClick={() => scrollPage(-1)}
        />
        <IconButton
          className={cx(styles.carouselButton, styles.carouselNext)}
          icon="chevron-right"
          label={collection.id === 'top-ten' ? 'Top 10 다음 작품' : `${collection.title} 다음 작품`}
          variant="secondary"
          size="l"
          disabled={!edges.next}
          onClick={() => scrollPage(1)}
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
