import { Suspense, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HomeWatchConfirm } from '@/app/previewFeatures';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { RECOMMEND_ENTRY_PATH } from '@/features/persona/entry';
import { HomeEditorRecommendations } from './HomeEditorRecommendations';
import { HomeFooter } from './HomeFooter';
import { HomeTopTen } from './HomeTopTen';
import styles from './HomePage.module.css';

function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isLightTheme, setIsLightTheme] = useState(false);
  const media = isLightTheme ? '/assets/figma/home/home-persona-demo-light' : '/assets/figma/home/home-persona-demo';

  useEffect(() => {
    const root = document.documentElement;
    const updateTheme = () => setIsLightTheme(root.dataset.theme === 'light');
    const observer = new MutationObserver(updateTheme);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    updateTheme();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || typeof window.matchMedia !== 'function') return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!reducedMotion.matches) {
      // 자동 재생이 차단되면 정지 이미지를 표시한다.
      void video.play().catch(() => undefined);
    }

    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) video.pause();
    };
    reducedMotion.addEventListener('change', handleMotionChange);
    return () => reducedMotion.removeEventListener('change', handleMotionChange);
  }, [media]);

  return (
    <div className={styles.heroMedia}>
      <video
        ref={videoRef}
        className={styles.heroVideo}
        data-light-theme={isLightTheme ? '' : undefined}
        aria-label="AI 페르소나가 상황에 맞는 작품을 추천하는 과정 시연"
        src={`${media}.mp4`}
        poster={`${media}.webp`}
        muted
        playsInline
        loop
        preload="none"
      />
    </div>
  );
}

/** Figma HOME-001 · 메인 홈. 아래에 실제 인기 작품 Top 10이 붙고, 에디터의 모먼트와 시연용 시청 확인 배너도 표시한다 */
export function HomePage() {
  const navigate = useNavigate();
  return (
    <div className={styles.home}>
      {HomeWatchConfirm && (
        <Suspense fallback={null}>
          <HomeWatchConfirm />
        </Suspense>
      )}

      <section className={styles.hero} aria-labelledby="home-title">
        <div className={styles.heroCopy}>
          <span className={styles.eyebrow}>
            <Icon name="sparkle" size="s" />
            <span>
              <span className={styles.en}>AI</span> 페르소나 추천
            </span>
          </span>
          <h1 id="home-title" className={styles.heroTitle}>
            오늘 뭐 볼지, 고르기 어렵다면
          </h1>
          <p className={styles.heroLead}>지금 상황만 말해주세요. AI 페르소나가 딱 맞는 작품을 골라드려요.</p>
          <Button size="l" trailingIcon="chevron-right" onClick={() => navigate(RECOMMEND_ENTRY_PATH)}>
            추천받기
          </Button>
        </div>
        <HeroVideo />
      </section>

      <HomeEditorRecommendations />

      <HomeTopTen />

      <HomeFooter />
    </div>
  );
}
