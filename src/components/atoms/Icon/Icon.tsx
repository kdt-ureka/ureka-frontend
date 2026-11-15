import { cx } from '@/lib/cx';
import styles from './Icon.module.css';
import { icons, type IconName } from './icons';

const PIXELS = { s: 16, m: 20, l: 24 } as const;
const SMALL_VIEWBOX: readonly IconName[] = ['like', 'dislike'];
/** 선과 함께 안쪽도 칠하는 아이콘(Figma icon/star) */
const FILLED: readonly IconName[] = ['star'];

export interface IconProps {
  name: IconName;
  /** Figma Size: L 24 / M 20 / S 16 */
  size?: keyof typeof PIXELS;
  /** Figma의 Circle=true 변형: 원형 배경(L 40 / M 32 / S 24, surface/raised) */
  circle?: boolean;
  className?: string;
}

export function Icon({ name, size = 'm', circle = false, className }: IconProps) {
  const box = SMALL_VIEWBOX.includes(name) ? 18 : 20;
  const px = PIXELS[size];
  const filled = FILLED.includes(name);
  return (
    <svg
      className={cx(styles.icon, circle && styles.circle, circle && styles[size], className)}
      width={px}
      height={px}
      viewBox={`0 0 ${box} ${box}`}
      fill="none"
      aria-hidden="true"
    >
      {icons[name].map((d) => (
        <path
          key={d}
          d={d}
          fill={filled ? 'currentColor' : undefined}
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
