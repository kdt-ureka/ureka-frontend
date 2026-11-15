import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/atoms/BrandLogo';
import { cx } from '@/lib/cx';
import styles from './Page.module.css';

export interface PageProps {
  title: string;
  /** 제목 아래 안내 문구 */
  description?: string;
  className?: string;
  /** auth·social은 가운데 카드(제목 가운데), recovery는 같은 카드에 머리말 왼쪽 정렬 */
  variant?: 'default' | 'auth' | 'social' | 'recovery';
  brand?: boolean;
  leading?: ReactNode;
  children?: ReactNode;
}

export function Page({ title, description, className, variant = 'default', brand, leading, children }: PageProps) {
  const body = (
    <>
      <header className={styles.header}>
        {leading}
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
      </header>
      {children}
    </>
  );
  return (
    <div
      className={cx(
        styles.page,
        (variant === 'auth' || variant === 'social' || variant === 'recovery') && styles.authPage,
        variant === 'recovery' && styles.recoveryPage,
        className,
      )}
    >
      {brand && <BrandLogo className={styles.brand} />}
      {variant === 'auth' || variant === 'social' || variant === 'recovery' ? <div className={styles.authCard}>{body}</div> : body}
    </div>
  );
}
