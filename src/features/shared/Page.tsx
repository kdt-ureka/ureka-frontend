import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/atoms/BrandLogo';
import { cx } from '@/lib/cx';
import styles from './Page.module.css';

export interface PageProps {
  title: ReactNode;
  /** 제목 아래 안내 문구 */
  description?: string;
  className?: string;
  /** auth·social은 가운데 카드(제목 가운데), recovery는 같은 카드에 머리말 왼쪽 정렬 */
  variant?: 'default' | 'auth' | 'social' | 'recovery';
  brand?: boolean;
  back?: ReactNode;
  /** 인증 카드 위에 표시하고, 카드와 겹치지 않도록 여백을 확보한다. */
  authNotice?: ReactNode;
  /** 넓은 화면에서 브랜드 영역을 로고 대신 채우는 그림(로그인 소개 모션). 좁은 화면에서는 로고만 보인다 */
  brandArt?: ReactNode;
  children?: ReactNode;
}

export function Page({ title, description, className, variant = 'default', brand, back, authNotice, brandArt, children }: PageProps) {
  const isAuth = variant !== 'default';
  const hasBack = Boolean(back);
  const body = (
    <>
      <header className={cx(styles.header, hasBack && styles.withBack)}>
        {hasBack && <div className={styles.back}>{back}</div>}
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
      </header>
      {children}
    </>
  );
  return (
    <div className={cx(styles.page, isAuth && styles.authPage, isAuth && Boolean(authNotice) && styles.authWithNotice, className)}>
      {isAuth && authNotice}
      {isAuth ? (
        <div className={styles.authFrame}>
          {brand && (
            <div className={cx(styles.brandPanel, Boolean(brandArt) && styles.withArt)}>
              {brandArt ? (
                <>
                  <div className={styles.brandArt}>{brandArt}</div>
                  <BrandLogo className={styles.narrowLogo} />
                </>
              ) : (
                <>
                  {/* 배경 그라데이션의 초록빛·푸른빛 두 겹. 서로 다른 방향으로 천천히 흐른다 */}
                  <span className={cx(styles.brandGlow, styles.brandGlowGreen)} aria-hidden="true" />
                  <span className={cx(styles.brandGlow, styles.brandGlowBlue)} aria-hidden="true" />
                  <BrandLogo />
                </>
              )}
            </div>
          )}
          <div className={cx(styles.authCard, variant === 'recovery' && styles.recoveryCard)}>{body}</div>
        </div>
      ) : (
        <>
          {brand && <BrandLogo />}
          {body}
        </>
      )}
    </div>
  );
}
