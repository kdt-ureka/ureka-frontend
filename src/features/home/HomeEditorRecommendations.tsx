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

const AUTO_DELAY_MS = 2200;
const SLIDE_DURATION_MS = 560;

function EditorArtwork({ slide }: { slide: (typeof slides)[number] }) {
  return (
    <span className={styles.editorMedia}>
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
  const [selection, setSelection] = useState({ index: 0, step: 1, moved: false });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function move(step: number) {
    setMessage(null);
    setSelection(({ index }) => ({ index: (index + step + slides.length) % slides.length, step, moved: true }));
  }

  useEffect(() => {
    if (hovered || focused || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const timeout = window.setTimeout(() => move(1), AUTO_DELAY_MS + (selection.moved ? SLIDE_DURATION_MS : 0));
    return () => window.clearTimeout(timeout);
  }, [focused, hovered, selection]);

  const wrappedOffset = selection.step > 0 ? 1 : slides.length - 1;
  const departingOffset = slides.length - wrappedOffset;
  const wrapsToFirstSlide = selection.moved && selection.step > 0 && selection.index === 0;
  const wrappedSlide = slides[(selection.index + wrappedOffset) % slides.length];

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
        {slides.map((slide, index) => {
          const offset = (index - selection.index + slides.length) % slides.length;
          const position = ['active', 'next', 'previous'][offset];
          const wraps = selection.moved && offset === wrappedOffset;
          return (
            <button
              key={slide.image}
              type="button"
              aria-label={slide.title}
              className={styles.editorSlide}
              data-position={position}
              data-departing={(selection.moved && offset === departingOffset) || undefined}
              data-wrap={wraps ? (wrapsToFirstSlide ? 'boundary' : 'regular') : undefined}
              tabIndex={offset === 0 ? 0 : -1}
              onClick={() => {
                if (offset) move(offset === 1 ? 1 : -1);
                else setMessage(`${slide.title} 아티클은 준비 중입니다.`);
              }}
            >
              <EditorArtwork slide={slide} />
            </button>
          );
        })}
        {selection.moved && (
          <div
            key={`${selection.index}:${selection.step}`}
            className={cx(styles.editorSlide, styles.editorOutgoing)}
            data-position={selection.step > 0 ? 'previous' : 'next'}
            data-boundary={wrapsToFirstSlide || undefined}
            aria-hidden="true"
          >
            <EditorArtwork slide={wrappedSlide} />
          </div>
        )}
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
