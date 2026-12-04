import { useEffect, useState, type CSSProperties } from 'react';
import { Icon } from '@/components/atoms/Icon';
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
  {
    title: '늘 엇갈리는 타이밍에만 사랑하는 영화들',
    lines: ['늘 엇갈리는 타이밍에만', '사랑하는 영화들'],
    image: 'crossed-timing',
    position: 'left top',
  },
] as const;

/** PD 요청(#101·#112 리뷰): 에디터 캐러셀은 1400ms 뒤 오른쪽 작품이 왼쪽으로 넘어간다 */
const AUTO_DELAY_MS = 1400;
const SLIDE_DURATION_MS = 560;
const CARD_OFFSETS = [-2, -1, 0, 1, 2] as const;

function EditorArtwork({ slide }: { slide: (typeof slides)[number] }) {
  return (
    <span className={styles.editorMedia}>
      <img
        src={`/assets/figma/home/editor/${slide.image}.webp`}
        alt=""
        draggable={false}
        data-thumbnail-frame={slide.image === 'crossed-timing' || undefined}
        style={{ objectPosition: slide.position }}
      />
      <span className={styles.editorTitle}>
        {slide.lines[0]}
        <br />
        {slide.lines[1]}
      </span>
    </span>
  );
}

export function HomeEditorRecommendations() {
  const [selection, setSelection] = useState({ index: 0, step: 0 });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function move(step: number) {
    setMessage(null);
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
    const timeout = window.setTimeout(() => move(1), AUTO_DELAY_MS);
    return () => window.clearTimeout(timeout);
  }, [focused, hovered, selection]);

  const activeDot = (((selection.index + selection.step) % slides.length) + slides.length) % slides.length;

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
        {CARD_OFFSETS.map((offset) => {
          const index = selection.index + offset;
          const position = offset - selection.step;
          const slide = slides[((index % slides.length) + slides.length) % slides.length];
          const outside = Math.abs(offset) > 1 && Math.abs(position) > 1;
          return (
            <button
              key={index}
              type="button"
              aria-label={slide.title}
              aria-hidden={outside || undefined}
              className={styles.editorSlide}
              style={{ '--editor-slot': position } as CSSProperties}
              data-position={position === 0 ? 'active' : Math.abs(position) > 1 ? 'outside' : undefined}
              data-departing={offset === 0 && selection.step ? (selection.step > 0 ? 'next' : 'prev') : undefined}
              tabIndex={position === 0 ? 0 : -1}
              onClick={() => {
                if (outside) return;
                if (position) move(Math.sign(position));
                else setMessage(`${slide.title} 아티클은 준비 중입니다.`);
              }}
            >
              <EditorArtwork slide={slide} />
            </button>
          );
        })}
      </div>
      {/* Figma HOME-001(4966:45555·45556): 콘텐츠 양끝의 20px 화살표 */}
      <button
        type="button"
        className={cx(styles.editorChevron, styles.editorChevronPrevious)}
        aria-label="이전 에디터 추천"
        onClick={() => move(-1)}
      >
        <Icon name="chevron-left" size="m" />
      </button>
      <button
        type="button"
        className={cx(styles.editorChevron, styles.editorChevronNext)}
        aria-label="다음 에디터 추천"
        onClick={() => move(1)}
      >
        <Icon name="chevron-right" size="m" />
      </button>
      {/* PD 요청(#101 리뷰)·Figma 4966:45570: 썸네일 수만큼 점, 넘길 때마다 밝은 점이 한 칸씩 오른쪽으로 */}
      <div className={styles.editorDots} aria-hidden="true">
        {slides.map((slide, dot) => (
          <span key={slide.image} data-active={dot === activeDot || undefined} />
        ))}
      </div>
      {message && (
        <p className={styles.editorStatus} role="status">
          {message}
        </p>
      )}
    </section>
  );
}
