import { useEffect, useState, type CSSProperties } from 'react';
import { IconButton } from '@/components/atoms/IconButton';
import { cx } from '@/lib/cx';
import styles from './HomePage.module.css';

const slides = [
  {
    title: '좋아한다는 말보다 오래 남는 영화들',
    lines: ['좋아한다는', '말보다 오래 남는 영화들'],
    image: 'lasting',
    position: 'center 6%',
  },
  { title: '빗소리가 배경음이 되는 영화들', lines: ['빗소리가', '배경음이 되는 영화들'], image: 'next', position: 'center' },
  { title: '빗소리가 배경음이 되는 영화들', lines: ['빗소리가', '배경음이 되는 영화들'], image: 'rain', position: 'center' },
] as const;

/** PD 요청(#101 댓글·#111): 에디터 캐러셀은 800ms 뒤 오른쪽 작품이 가운데로 온다 */
const AUTO_DELAY_MS = 800;
/** 카드는 제자리에 두고 그림·제목만 바뀐다. 새 그림이 이전 그림 위로 서서히 나타난다 */
const FADE_DURATION_MS = 600;
const CARD_OFFSETS = [-1, 0, 1] as const;

function slideAt(index: number) {
  return slides[((index % slides.length) + slides.length) % slides.length];
}

function EditorArtwork({ slide, entering = false }: { slide: (typeof slides)[number]; entering?: boolean }) {
  return (
    <span className={cx(styles.editorMedia, entering && styles.editorMediaEntering)}>
      <img src={`/assets/figma/home/editor/${slide.image}.webp`} alt="" draggable={false} style={{ objectPosition: slide.position }} />
      <span className={styles.editorTitle}>
        {slide.lines[0]}
        <br />
        {slide.lines[1]}
      </span>
    </span>
  );
}

export function HomeEditorRecommendations() {
  const [selection, setSelection] = useState<{ index: number; previous: number | null }>({ index: 0, previous: null });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function move(step: number) {
    setMessage(null);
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
    <section className={cx(styles.section, styles.editorSection)} aria-labelledby="editor-title">
      <header className={styles.sectionHeader}>
        <h2 id="editor-title" className={styles.sectionTitle}>
          에디터의 발견
        </h2>
        <p className={styles.sectionLead}>유레카 에디터들이 취향을 가득 담아 선별한 작품들을 만나 보세요!</p>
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
            <button
              key={offset}
              type="button"
              aria-label={slide.title}
              className={styles.editorSlide}
              style={{ '--editor-slot': offset } as CSSProperties}
              data-position={offset === 0 ? 'active' : undefined}
              tabIndex={offset === 0 ? 0 : -1}
              onClick={() => {
                if (offset) move(offset);
                else setMessage(`${slide.title} 아티클은 준비 중입니다.`);
              }}
            >
              {selection.previous !== null && (
                <EditorArtwork key={`from-${selection.previous}`} slide={slideAt(selection.previous + offset)} />
              )}
              <EditorArtwork key={`to-${selection.index}`} slide={slide} entering={selection.previous !== null} />
            </button>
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
      {message && (
        <p className={styles.editorStatus} role="status">
          {message}
        </p>
      )}
    </section>
  );
}
