import { cx } from '@/lib/cx';
import styles from './OttLogo.module.css';

export const OTT_NAMES = {
  netflix: '넷플릭스',
  tving: '티빙',
  coupangplay: '쿠팡플레이',
  disneyplus: '디즈니+',
  wavve: '웨이브',
  watcha: '왓챠',
  laftel: '라프텔',
} as const;

export type OttService = keyof typeof OTT_NAMES;

const OTT_ASSETS: Record<OttService, string> = {
  netflix: '/assets/figma/onboarding/ott-netflix.png',
  tving: '/assets/figma/onboarding/ott-tving.png',
  coupangplay: '/assets/figma/onboarding/ott-coupangplay.png',
  disneyplus: '/assets/figma/onboarding/ott-disneyplus.webp',
  wavve: '/assets/figma/onboarding/ott-wavve.png',
  watcha: '/assets/figma/onboarding/ott-watcha.png',
  laftel: '/assets/figma/onboarding/ott-laftel.png',
};

/** API의 시청처 ID는 UUID라서 로고는 표시 이름으로 찾는다. 모르는 이름은 그대로 돌려준다 */
export function ottServiceOf(name: string): OttService {
  const found = (Object.entries(OTT_NAMES) as Array<[OttService, string]>).find(([, label]) => label === name);
  return found ? found[0] : (name as OttService);
}

/** API가 목록에 없는 서비스를 보내도 화면이 죽지 않게 받은 값을 그대로 쓴다 */
export function ottName(service: OttService): string {
  return OTT_NAMES[service] ?? service;
}

export interface OttLogoProps {
  service: OttService;
  size?: 's' | 'm' | 'l';
  /** 옆에 서비스 이름 글자가 있으면 true */
  decorative?: boolean;
  className?: string;
}

export function OttLogo({ service, size = 'm', decorative = false, className }: OttLogoProps) {
  const name = ottName(service);
  const a11y = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name };
  return (
    <span {...a11y} className={cx(styles.logo, styles[size], className)}>
      <img className={styles.image} src={OTT_ASSETS[service]} alt="" />
    </span>
  );
}
