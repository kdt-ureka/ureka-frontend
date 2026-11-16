import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './SocialButton.module.css';

/** Figma 문구 규칙: 「브랜드명 로그인」 */
const LABELS = { kakao: '카카오 로그인', naver: '네이버 로그인', apple: 'Apple 로그인', google: 'Google 로그인' } as const;
/** Figma Brand Logo(102:243)에서 받은 공식 로고. 색·비율은 바꾸지 않는다 */
const LOGOS = {
  kakao: '/assets/brand/social/kakao.svg',
  naver: '/assets/brand/social/naver.svg',
  apple: '/assets/brand/social/apple.svg',
  google: '/assets/brand/social/google.svg',
} as const;

export type SocialProvider = keyof typeof LABELS;

export interface SocialButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  provider: SocialProvider;
  label?: string;
}

/** Figma Social Login Button (101:401). Apple·Google은 테마에 따라 각 사의 다크·라이트 스타일로 바뀐다 */
export function SocialButton({ provider, label = LABELS[provider], className, type = 'button', ...rest }: SocialButtonProps) {
  return (
    <button {...rest} type={type} className={cx(styles.button, styles[provider], className)}>
      <span className={styles.logoBox} aria-hidden="true">
        {provider === 'apple' ? (
          // Apple 로고는 버튼 글자색(다크 검정·라이트 흰색)을 따라야 해서 마스크로 칠한다
          <span className={styles.appleLogo} style={{ maskImage: `url(${LOGOS.apple})` }} />
        ) : (
          <img src={LOGOS[provider]} alt="" />
        )}
      </span>
      <span>{label}</span>
    </button>
  );
}
