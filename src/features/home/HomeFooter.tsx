import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/atoms/BrandLogo';
import { Icon } from '@/components/atoms/Icon';
import styles from './HomeFooter.module.css';

const THEME_KEY = 'ureka-theme';
const ADMIN_LOGIN_PATH = '/admin/login';
const ADMIN_CLICKS = 5;

/** Figma Footer (3417:19576) · 메인 홈에만 붙는다 (#77) */
export function HomeFooter() {
  const navigate = useNavigate();
  const [isLight, setIsLight] = useState(() => document.documentElement.dataset.theme === 'light');
  const [clicks, setClicks] = useState(0);

  const toggleTheme = () => {
    const next = isLight ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem(THEME_KEY, next);
    setIsLight(!isLight);
  };

  // 저작권 문구를 5번 연속 누르면 관리자 로그인으로 간다. 로그인 여부와 관계없고, 권한 검사는 서버가 한다
  const onCopyrightClick = () => {
    const next = clicks + 1;
    if (next >= ADMIN_CLICKS) {
      setClicks(0);
      void navigate(ADMIN_LOGIN_PATH);
      return;
    }
    setClicks(next);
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
        <span>이용약관</span>
        <span className={styles.dot}>·</span>
        <strong className={styles.strong}>개인정보처리방침</strong>
        <span className={styles.dot}>·</span>
        <span>공지사항</span>
        <span className={styles.dot}>·</span>
        <span>문의하기</span>
      </p>
      <p className={styles.caption}>유레카서비스코리아 유한회사 통신판매업신고번호. None</p>
      <p className={styles.info}>
        <span>대표</span>
        <span>규진</span>
        <span>·</span>
        <span>문의</span>
        <span>korea@ureka.com</span>
      </p>
      <div className={styles.tmdb}>
        <img src="/assets/brand/tmdb.svg" width={22} height={16} alt="TMDB" />
        <div className={styles.tmdbText}>
          <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
          <p>Streaming availability data provided by JustWatch.</p>
        </div>
      </div>
      <p className={styles.caption}>주소: 2026 KT Cloud Tech up 3회차</p>
      <p className={styles.caption} onClick={onCopyrightClick}>
        © 2026 ureka. All rights reserved.
      </p>
    </footer>
  );
}
