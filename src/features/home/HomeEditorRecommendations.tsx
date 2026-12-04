import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { IconButton } from '@/components/atoms/IconButton';
import { cx } from '@/lib/cx';
import { articlePath, featuredArticles, type EditorialArticle } from '@/features/discover/editorial';
import styles from './HomePage.module.css';

const HOME_DELAY_MS = 2200;
const DISCOVERY_DELAY_MS = 800;
const SLIDE_DURATION_MS = 560;
const CARD_OFFSETS = [-2, -1, 0, 1, 2] as const;

function EditorArtwork({ slide }: { slide: EditorialArticle }) {
  return (
    <span className={styles.editorMedia}>
      <img src={slide.cover} alt="" draggable={false} style={{ objectPosition: slide.position }} />
      <span className={styles.editorTitle}>
        {slide.lines[0]}
        <br />
        {slide.lines[1]}
      </span>
    </span>
  );
}

export function HomeEditorRecommendations({ discovery = false }: { discovery?: boolean }) {
  const delay = discovery ? DISCOVERY_DELAY_MS : HOME_DELAY_MS;
  const [selection, setSelection] = useState({ index: 0, step: 0 });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  function move(step: number) {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    setSelection((current) => {
      if (current.step) return current;
      return reduceMotion ? { index: current.index + step, step: 0 } : { ...current, step };
    });
  }

  useEffect(() => {
    if (!selection.step) return;
    const timeout = window.setTimeout(() => {
      setSelection(({ index, step }) => ({ index: index + step, step: 0 }));
    }, SLIDE_DURATION_MS);
    return () => window.clearTimeout(timeout);
  }, [selection.step]);

  useEffect(() => {
    if (selection.step || hovered || focused || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const timeout = window.setTimeout(() => move(1), delay);
    return () => window.clearTimeout(timeout);
  }, [delay, focused, hovered, selection]);

  return (
    <section className={cx(styles.section, styles.editorSection)} aria-labelledby="editor-title">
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
        style={{ '--editor-slide-duration': `${SLIDE_DURATION_MS}ms` } as CSSProperties}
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
          const index = selection.index + offset;
          const position = offset - selection.step;
          const slide = featuredArticles[((index % featuredArticles.length) + featuredArticles.length) % featuredArticles.length];
          const outside = Math.abs(offset) > 1 && Math.abs(position) > 1;
          return (
            <Link
              key={index}
              to={articlePath(slide.slug)}
              aria-label={slide.title}
              aria-hidden={outside || undefined}
              className={styles.editorSlide}
              style={{ '--editor-slot': position } as CSSProperties}
              data-position={position === 0 ? 'active' : undefined}
              data-departing={(offset === 0 && selection.step !== 0) || undefined}
              tabIndex={position === 0 ? 0 : -1}
              onClick={(event) => {
                if (!position && !selection.step) return;
                event.preventDefault();
                if (position && !outside) move(Math.sign(position));
              }}
            >
              <EditorArtwork slide={slide} />
            </Link>
          );
        })}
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
      </div>
    </section>
  );
}
