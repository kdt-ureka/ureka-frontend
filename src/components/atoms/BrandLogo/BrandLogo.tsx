import { Link } from 'react-router-dom';
import { cx } from '@/lib/cx';
import styles from './BrandLogo.module.css';

export interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className }: BrandLogoProps) {
  return (
    <Link to="/" className={cx(styles.logo, className)} aria-label="홈으로 이동">
      ureka
    </Link>
  );
}
