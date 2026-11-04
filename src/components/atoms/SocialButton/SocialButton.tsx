import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './SocialButton.module.css';

const LABELS = { kakao: '카카오', google: '구글', naver: '네이버', apple: '애플' } as const;
const ASSETS = {
  kakao: '/assets/brand/social/kakao.svg',
  google: '/assets/brand/social/google.svg',
  naver: '/assets/brand/social/naver.svg',
  apple: '/assets/brand/social/apple.svg',
} as const;

export type SocialProvider = keyof typeof LABELS;

export interface SocialButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  provider: SocialProvider;
  label?: string;
}

export function SocialButton({
  provider,
  label = `${LABELS[provider]}로 계속하기`,
  className,
  type = 'button',
  ...rest
}: SocialButtonProps) {
  return (
    <button {...rest} type={type} aria-label={label} className={cx(styles.button, className)}>
      <img className={styles.logo} src={ASSETS[provider]} alt="" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
