import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/atoms/Icon';
import { IconButton } from '@/components/atoms/IconButton';
import { cx } from '@/lib/cx';
import { articlePath, featuredArticles, type EditorialArticle } from '@/features/discover/editorial';
import styles from './HomePage.module.css';

/** PD 요청(#101 댓글·#111): 에디터 캐러셀은 홈·발견 모두 800ms 뒤 오른쪽 작품이 가운데로 온다 */
const AUTO_DELAY_MS = 800;
/** 카드는 제자리에 두고 그림·제목만 바뀐다. 새 그림이 이전 그림 위로 서서히 나타난다 */
const FADE_DURATION_MS = 600;
const CARD_OFFSETS = [-1, 0, 1] as const;

function slideAt(index: number) {
  return featuredArticles[((index % featuredArticles.length) + featuredArticles.length) % featuredArticles.length];
}

/** Figma SHORTS-001 가운데 카드 왼쪽 위 유레카 배지(4778:37051, 30×29) */
function EditorBadge() {
  return (
    <svg className={styles.editorBadge} width="30" height="29" viewBox="0 0 30 29" fill="none" aria-hidden="true">
      <rect x="0.183" y="0.183" width="29.634" height="28.634" rx="14.317" fill="#1A1A1F" stroke="#4A4A53" strokeWidth="0.366" />
      <path
        d="M19.3316 10.5293L16.0995 14.6764H17.93L15.072 18.4705H10.6685L13.8344 14.4577H11.9866L14.9166 10.5293H19.3316Z"
        fill="#90FF40"
      />
    </svg>
  );
}

function EditorArtwork({ slide, badge, entering = false }: { slide: EditorialArticle; badge: boolean; entering?: boolean }) {
  return (
    <span className={cx(styles.editorMedia, entering && styles.editorMediaEntering)}>
      <img src={slide.cover} alt="" draggable={false} style={{ objectPosition: slide.position }} />
      {badge && <EditorBadge />}
      <span className={styles.editorTitle}>
        {slide.lines[0]}
        <br />
        {slide.lines[1]}
      </span>
    </span>
  );
}

export function HomeEditorRecommendations({ discovery = false }: { discovery?: boolean }) {
  const [selection, setSelection] = useState<{ index: number; previous: number | null }>({ index: 0, previous: null });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  function move(step: number) {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    setSelection((current) => {
      if (current.previous !== null) return current;
      return { index: current.index + step, previous: reduceMotion ? null : current.index };
    });
  }

  useEffect(() => {
    if (selection.previous === null) return;
    const timeout = window.setTimeout(() => setSelection(({ index }) => ({ index, previous: null })), FADE_DURATION_MS);
    return () => window.clearTimeout(timeout);
  }, [selection.previous]);

  useEffect(() => {
    if (selection.previous !== null || hovered || focused || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const timeout = window.setTimeout(() => move(1), AUTO_DELAY_MS);
    return () => window.clearTimeout(timeout);
  }, [focused, hovered, selection]);

  return (
    <section className={cx(styles.section, styles.editorSection, discovery && styles.discoveryEditor)} aria-labelledby="editor-title">
      <header className={styles.sectionHeader}>
        <h2 id="editor-title" className={styles.sectionTitle}>
          에디터의 발견
        </h2>
        <p className={styles.sectionLead}>
          {discovery
            ? '지금 유레카에서 가장 인기있는 작품을 발견 해보세요!'
            : '유레카 에디터들이 취향을 가득 담아 선별한 작품들을 만나 보세요!'}
        </p>
      </header>
      <div
        className={styles.editorCarousel}
        style={{ '--editor-fade-duration': `${FADE_DURATION_MS}ms` } as CSSProperties}
        role="group"
        aria-label="에디터 추천 아티클"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
        }}
      >
        {CARD_OFFSETS.map((offset) => {
          const slide = slideAt(selection.index + offset);
          return (
            <Link
              key={offset}
              to={articlePath(slide.slug)}
              aria-label={slide.title}
              className={styles.editorSlide}
              style={{ '--editor-slot': offset } as CSSProperties}
              data-position={offset === 0 ? 'active' : undefined}
              tabIndex={offset === 0 ? 0 : -1}
              onClick={(event) => {
                if (!offset && selection.previous === null) return;
                event.preventDefault();
                if (offset) move(offset);
              }}
            >
              {selection.previous !== null && (
                <EditorArtwork key={`from-${selection.previous}`} slide={slideAt(selection.previous + offset)} badge={discovery} />
              )}
              <EditorArtwork key={`to-${selection.index}`} slide={slide} badge={discovery} entering={selection.previous !== null} />
            </Link>
          );
        })}
        {!discovery && (
          <>
            <IconButton
              className={cx(styles.editorArrow, styles.carouselPrevious)}
              icon="chevron-left"
              label="이전 에디터 추천"
              variant="secondary"
              size="l"
              onClick={() => move(-1)}
            />
            <IconButton
              className={cx(styles.editorArrow, styles.carouselNext)}
              icon="chevron-right"
              label="다음 에디터 추천"
              variant="secondary"
              size="l"
              onClick={() => move(1)}
            />
          </>
        )}
      </div>
      {/* Figma SHORTS-001(4914:45542): 발견은 원형 버튼 대신 콘텐츠 양끝의 20px 화살표만 둔다 */}
      {discovery && (
        <>
          <button
            type="button"
            className={cx(styles.discoveryArrow, styles.discoveryPrevious)}
            aria-label="이전 에디터 추천"
            onClick={() => move(-1)}
          >
            <Icon name="chevron-left" size="m" />
          </button>
          <button
            type="button"
            className={cx(styles.discoveryArrow, styles.discoveryNext)}
            aria-label="다음 에디터 추천"
            onClick={() => move(1)}
          >
            <Icon name="chevron-right" size="m" />
          </button>
        </>
      )}
    </section>
  );
}
