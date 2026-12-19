import { useState } from 'react';
import { BrandLogo } from '@/components/atoms/BrandLogo';
import { Icon } from '@/components/atoms/Icon';
import { HomePrivacyDialog } from './HomePrivacyDialog';
import { HomeTermsDialog } from './HomeTermsDialog';
import styles from './HomeFooter.module.css';

const THEME_KEY = 'ureka-theme';

/** Figma Footer (3417:19576) · 메인 홈에만 붙는다 (#77) */
export function HomeFooter() {
  const [isLight, setIsLight] = useState(() => document.documentElement.dataset.theme === 'light');
  const [termsOpen, setTermsOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const toggleTheme = () => {
    const next = isLight ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem(THEME_KEY, next);
    setIsLight(!isLight);
  };

  return (
    <footer className={styles.footer}>
      <div className={styles.top}>
        <BrandLogo className={styles.logo} />
        <button
          type="button"
          className={styles.themeButton}
          aria-label={isLight ? '다크 모드로 전환' : '라이트 모드로 전환'}
          onClick={toggleTheme}
        >
          <Icon name={isLight ? 'moon' : 'sun'} />
        </button>
      </div>
      <p className={styles.links}>
        <button type="button" className={styles.link} onClick={() => setTermsOpen(true)}>
          이용약관
        </button>
        <span className={styles.dot}>·</span>
        <button type="button" className={`${styles.link} ${styles.strong}`} onClick={() => setPrivacyOpen(true)}>
          개인정보처리방침
        </button>
      </p>
      <div className={styles.tmdb}>
        <img src="/assets/brand/tmdb.svg" width={22} height={16} alt="TMDB" />
        <div className={styles.tmdbText}>
          <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
          <p>Streaming availability data provided by JustWatch.</p>
        </div>
      </div>
      <p className={styles.caption}>© 2026 ureka. All rights reserved.</p>
      <HomeTermsDialog open={termsOpen} onClose={() => setTermsOpen(false)} />
      <HomePrivacyDialog open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </footer>
  );
}
