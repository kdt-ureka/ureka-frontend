import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { BrandLogo } from '@/components/atoms/BrandLogo';
import { Icon } from '@/components/atoms/Icon';
import type { OttService } from '@/components/atoms/OttLogo';
import { OttLogos } from '@/components/molecules/OttLogos';
import { cx } from '@/lib/cx';
import styles from './LoginShowcase.module.css';

const ASSETS = '/assets/figma/auth/showcase';
const PROMPT = '밥 먹으면서 볼 컨텐츠 추천해줘';

interface ShowcaseWork {
  title: string;
  rating: string;
  meta: string;
  plot: string;
  services: OttService[];
  /** 가운데 카드의 포스터 */
  poster: string;
  /** 양옆 흐린 카드의 포스터 */
  sidePoster: string;
  /** 보러 가기 장면에서 가운데 카드에 쓰는 어두운 포스터 */
  watchPoster?: string;
  /** 가운데 카드 기준 포스터 높이(Figma: 작품마다 다르다) */
  posterHeight: number;
  /** 가운데 카드 포스터의 Figma 자르기(%, 너비·높이·왼쪽·위) */
  crop: [number, number, number, number];
  /** 제목 위 그라데이션 높이(Figma 215.3 · 빅 피쉬만 151.3) */
  infoHeight: number;
  /** 추천 이유. Figma 줄바꿈 그대로 한 줄씩, *로 감싼 부분만 강조한다 */
  reason: string[];
}

/** Figma 로그인 모션(7554:134020)의 추천 카드 3장. 실제 데이터가 아닌 소개용 고정 문구다 */
const WORKS: ShowcaseWork[] = [
  {
    title: '리틀 포레스트',
    rating: '4.3',
    meta: '힐링·자연·음식 · 90분',
    plot: '계절마다 달라지는 자연 속에서 직접 농사지은 재료로 음식을 만들어 먹으며....',
    services: ['netflix'],
    poster: `${ASSETS}/little-forest.webp`,
    sidePoster: `${ASSETS}/little-forest-side.webp`,
    posterHeight: 345.84,
    crop: [127.45, 121.9, -25, -0.02],
    infoHeight: 215.3,
    reason: ['따뜻한 음식이 만들어지는 과정과', '아름다운 사계절 풍경을 보며 *여유롭게*', '*식사하기 좋은 힐링 영화*에요'],
  },
  {
    title: '바닷마을 다이어리',
    rating: '4.0',
    meta: '가족·드라마 · 90분',
    plot: '네 자매가 한집에서 생활하며 계절을 보내고, 소소한 일상 속에서 서로에게 가족이...',
    services: ['netflix', 'tving'],
    poster: `${ASSETS}/our-little-sister.webp`,
    sidePoster: `${ASSETS}/our-little-sister-side.webp`,
    posterHeight: 241.01,
    crop: [100, 140.37, 0, -44.8],
    infoHeight: 215.3,
    reason: ['푸른 바다와 소박한 집밥, 자매들의 따뜻한 일상이 어우러져 *식사하며 편안하게*', '*즐기기 좋은 영화*에요'],
  },
  {
    title: '빅 피쉬',
    rating: '4.2',
    meta: '모험·판타지 · 125분',
    plot: '아버지 에드워드는 평생 자신이 겪은 놀라운 모험담을 이야기하는 것을 좋아한다...',
    services: ['netflix', 'tving', 'coupangplay'],
    poster: `${ASSETS}/big-fish.webp`,
    sidePoster: `${ASSETS}/big-fish-side.webp`,
    watchPoster: `${ASSETS}/big-fish-watch.webp`,
    posterHeight: 291.8,
    crop: [104.13, 111.2, -2.07, -11.11],
    infoHeight: 151.3,
    reason: ['상상력을 자극하는 동화 같은 이야기와', '화려한 영상미가 *식사 시간에 즐거운*', '*몰입감을 선사하는 영화*에요'],
  },
];

/**
 * 장면 순서(Figma 프로토타입 7554:134882 → 134064 → … → 134844 → 134064 반복).
 * logo → empty → input(빈 입력창) → typing(직접 입력 후 전송) → work0·work1·work2(추천 카드) →
 * watch(보러 가기 누름) → fade → logoEnd. PD 리뷰(#160)로 말풍선 장면(Figma 7554:134141)은 뺐다.
 */
type Scene = 'logo' | 'empty' | 'input' | 'typing' | 'work0' | 'work1' | 'work2' | 'watch' | 'fade' | 'logoEnd';

/** Figma 전환은 모두 Smart animate · Ease out 300ms. 각 장면은 전환이 끝난 뒤 지연 시간만큼 머문다 */
const TRANSITION = 300;
const HOLD: Record<Exclude<Scene, 'typing'>, number> = {
  logo: 800,
  empty: 400,
  input: 400,
  /* PD 리뷰(#160) 4차: 작품별 1500 / 1500 / 1000ms */
  work0: 1500,
  work1: 1500,
  work2: 1000,
  watch: 600,
  fade: 300,
  logoEnd: 800,
};
const NEXT: Record<Scene, Scene> = {
  logo: 'empty',
  empty: 'input',
  input: 'typing',
  typing: 'work0',
  work0: 'work1',
  work1: 'work2',
  work2: 'watch',
  watch: 'fade',
  fade: 'logoEnd',
  logoEnd: 'empty',
};
/** PD 요청(#159): 입력창에 한 글자씩 직접 입력한 뒤 전송 버튼을 누른다. PD 리뷰(#160): 1.5배 빠르게 */
const TYPE_INTERVAL = 40;
const PRESS = 150;
/** PD 요청(#159): 보러 가기 버튼이 눌리는 효과. 버튼이 초록으로 바뀐 뒤 누른다 */
const WATCH_PRESS_AT = TRANSITION + 200;
/** PD 리뷰(#160) 3차: 카드가 자리에 도착할 때마다 초록빛이 한 번 커졌다 줄어든다. 첫 카드는 떠오르기(200 + 625ms)가 끝난 뒤 */
const CARDS_LANDED = 200 + 625;
/** 첫 카드 도착부터 다음 카드 도착(다음 작품 전환이 끝날 때)까지. 초록빛이 이 시간 동안 한 번 커졌다 줄어든다 */
const GLOW_PULSE = TRANSITION + HOLD.work0 + TRANSITION - CARDS_LANDED;

/** 지금 작품 기준 자리: 0 가운데, 1 오른쪽, 2 왼쪽 */
const POSITIONS = ['posCenter', 'posRight', 'posLeft'] as const;
const WORK_SCENES: Partial<Record<Scene, number>> = { work0: 0, work1: 1, work2: 2, watch: 2 };

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

function Reason({ lines, strong }: { lines: string[]; strong: boolean }) {
  return (
    <p className={styles.why}>
      {lines.map((line) => (
        <span key={line} className={styles.whyLine}>
          {line.split('*').map((part, index) =>
            index % 2 === 1 ? (
              <span key={part} className={strong ? styles.highlightBrand : styles.highlight}>
                {part}
              </span>
            ) : (
              part
            ),
          )}
        </span>
      ))}
    </p>
  );
}

/** Figma 추천 카드(가운데 220.5 × 347 기준). 양옆 카드는 같은 카드를 줄여 흐리게 둔다 */
function ShowcaseCard({ work, side }: { work: ShowcaseWork; side?: boolean }) {
  return (
    <div
      className={cx(styles.card, work.infoHeight < 200 && styles.shortInfo, side && styles.sideCard)}
      style={{ '--poster-height': `${work.posterHeight}px`, '--info-height': `${work.infoHeight}px` } as CSSProperties}
    >
      <div className={styles.posterBox}>
        {side ? (
          <img className={styles.posterFill} src={work.sidePoster} alt="" />
        ) : (
          <>
            <img
              className={styles.posterCrop}
              src={work.poster}
              alt=""
              style={{ width: `${work.crop[0]}%`, height: `${work.crop[1]}%`, left: `${work.crop[2]}%`, top: `${work.crop[3]}%` }}
            />
            {work.watchPoster && <img className={cx(styles.posterFill, styles.posterWatch)} src={work.watchPoster} alt="" />}
          </>
        )}
      </div>
      <div className={styles.info}>
        <div className={styles.infoInner}>
          <div className={styles.metaRow}>
            <OttLogos services={work.services} />
            <span className={styles.meta}>{work.meta}</span>
          </div>
          <div className={styles.titleLine}>
            <span className={styles.title}>{work.title}</span>
            <span className={styles.rating}>
              <Icon name="star" size="s" className={styles.star} />
              {work.rating}
            </span>
          </div>
          <p className={styles.plot}>{work.plot}</p>
        </div>
      </div>
      <div className={styles.panel}>
        <div className={styles.reason}>
          <div className={styles.reasonHead}>
            <span className={styles.reasonLabel}>
              <svg className={styles.reasonIcon} width={16} height={16} viewBox="0 0 16 16" aria-hidden="true">
                <path d="M14 2.57031L9.52292 8.24136H12.0585L8.09967 13.4296H2L6.38538 7.94217H3.82591L7.88438 2.57031H14Z" />
              </svg>
              추천 이유
            </span>
            <Icon name="chevron-down" size="s" className={styles.chevron} />
          </div>
          <Reason lines={work.reason} strong={!side} />
        </div>
        <div className={styles.actions}>
          <span className={styles.cta}>보러 가기</span>
          <span className={styles.wish}>
            <Icon name="heart" size="s" className={styles.wishIcon} />
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * PD 이슈 #159: 로그인 화면 왼쪽 브랜드 영역의 서비스 핵심 기능 소개 모션(Figma 로그인 모션 7554:134020).
 * 질문을 입력해 보내면 추천 카드 3장을 보여 주고 보러 가기를 누르는 흐름을 반복한다.
 * 화면을 꾸미는 그림이라 스크린 리더에는 읽히지 않고, 움직임 줄이기 설정에서는 첫 장면(로고)에 멈춘다.
 */
export function LoginShowcase() {
  const [scene, setScene] = useState<Scene>('logo');
  const [typed, setTyped] = useState(0);
  const [sendPressed, setSendPressed] = useState(false);
  const [watchPressed, setWatchPressed] = useState(false);
  const [glowPulse, setGlowPulse] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const timers: number[] = [];
    const later = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));
    if (scene === 'typing') {
      setTyped(0);
      for (let index = 1; index <= PROMPT.length; index += 1) later(TYPE_INTERVAL * index, () => setTyped(index));
      const typedAt = TYPE_INTERVAL * PROMPT.length;
      later(typedAt + HOLD.input, () => setSendPressed(true));
      later(typedAt + HOLD.input + PRESS, () => {
        setSendPressed(false);
        setScene('work0');
      });
    } else {
      if (scene === 'watch') {
        later(WATCH_PRESS_AT, () => setWatchPressed(true));
        later(WATCH_PRESS_AT + PRESS, () => setWatchPressed(false));
      }
      if (scene === 'work0') later(CARDS_LANDED, () => setGlowPulse((count) => count + 1));
      if (scene === 'work1' || scene === 'work2') later(TRANSITION, () => setGlowPulse((count) => count + 1));
      if (scene === 'empty') setTyped(0);
      later(TRANSITION + HOLD[scene], () => setScene(NEXT[scene]));
    }
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [scene]);

  const activeWork = WORK_SCENES[scene];
  const showCards = activeWork !== undefined;
  const showInput = scene === 'input' || scene === 'typing';
  const inputGone = !showInput && scene !== 'logo' && scene !== 'empty' && scene !== 'logoEnd';
  /** 카드가 한 칸씩 넘어갈 때 왼쪽 카드는 오른쪽으로 건너가야 해서, 옮겨 가는 동안은 숨겼다가 나타나게 한다 */
  const previousWork = useRef<number | undefined>(undefined);
  const wrapping =
    activeWork !== undefined && previousWork.current !== undefined && previousWork.current !== activeWork
      ? (activeWork + 1) % WORKS.length
      : undefined;
  useEffect(() => {
    previousWork.current = activeWork;
  }, [activeWork]);
  /** 카드가 사라지는 동안에는 마지막 작품(빅 피쉬) 자리를 그대로 둔다 */
  const shownWork = activeWork ?? (scene === 'fade' || scene === 'logoEnd' ? WORKS.length - 1 : 0);
  const showLogo = scene === 'logo' || scene === 'logoEnd';
  /** PD 리뷰(#160): 카드가 사라지는 동안에도 보러 가기 장면의 흐린 상태를 유지한다 */
  const watching = scene === 'watch' || scene === 'fade';
  const text = PROMPT.slice(0, typed);

  return (
    <div className={styles.showcase} data-theme="dark" data-scene={scene}>
      <span className={styles.sheen} aria-hidden="true" />
      <div className={cx(styles.logoScene, showLogo && styles.shown)}>
        <span className={styles.spark} aria-hidden="true">
          FIND YOUR SPARK
        </span>
        <BrandLogo className={styles.logo} />
      </div>
      <div className={styles.stage} aria-hidden="true">
        <span
          style={{ '--glow-pulse': `${GLOW_PULSE}ms` } as CSSProperties}
          className={cx(
            styles.glow,
            showCards && scene !== 'watch' && styles.shown,
            glowPulse > 0 && (glowPulse % 2 === 1 ? styles.pulseA : styles.pulseB),
          )}
        >
          {/* PD 리뷰(#160) 5차: 가장 작을 때는 Figma 7619:135929, 가장 클 때는 7554:134176의 초록빛 */}
          <span className={styles.glowMin}>
            <img src={`${ASSETS}/glow-core-min.svg`} alt="" />
          </span>
          <span className={styles.glowMax}>
            <img src={`${ASSETS}/glow-core.svg`} alt="" />
          </span>
        </span>
        <span className={cx(styles.glowWatch, scene === 'watch' && styles.shown)}>
          <img src={`${ASSETS}/glow-core-watch.svg`} alt="" />
        </span>
        <div className={cx(styles.input, showInput && styles.shown, inputGone && styles.inputGone, text && styles.inputTyped)}>
          <span className={styles.inputTool}>
            <Icon name="sliders" size="m" />
          </span>
          <span className={cx(styles.inputText, !text && styles.placeholder)}>{text || '오늘 뭐 보지?'}</span>
          {/* PD 리뷰(#160): 글자를 다 입력한 뒤에 전송 버튼이 켜진다 */}
          <span className={cx(styles.send, typed === PROMPT.length && styles.sendReady, sendPressed && styles.pressed)}>
            <Icon name="arrow-up" size="m" />
          </span>
        </div>
        <p className={cx(styles.answer, showCards && styles.shown)}>
          {/* PD 리뷰(#160) 3차 문구 */}
          밥 먹는 동안 볼
          <br />
          작품 3개를 골라봤어요!
        </p>
        <div className={cx(styles.cards, showCards && styles.shown, watching && styles.watching, watchPressed && styles.watchPressed)}>
          {WORKS.map((work, index) => {
            const position = POSITIONS[(index - shownWork + WORKS.length) % WORKS.length];
            return (
              <div key={work.title} className={cx(styles.slot, styles[position], index === wrapping && styles.wrapIn)}>
                <div className={styles.faceMain}>
                  <ShowcaseCard work={work} />
                </div>
                <div className={styles.faceSide}>
                  <ShowcaseCard work={work} side />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
