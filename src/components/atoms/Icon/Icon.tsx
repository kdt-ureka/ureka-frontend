import { cx } from '@/lib/cx';
import styles from './Icon.module.css';
import { icons, type IconName } from './icons';

const PIXELS = { s: 16, m: 20, l: 24 } as const;
const SMALL_VIEWBOX: readonly IconName[] = ['like', 'dislike'];

export interface IconProps {
  name: IconName;
  size?: keyof typeof PIXELS;
  /** Figma의 Circle=true 변형 */
  circle?: boolean;
  className?: string;
}

export function Icon({ name, size = 'm', circle = false, className }: IconProps) {
  const box = SMALL_VIEWBOX.includes(name) ? 18 : 20;
  const px = PIXELS[size];
  return (
    <svg
      className={cx(styles.icon, circle && styles.circle, className)}
      width={px}
      height={px}
      viewBox={`0 0 ${box} ${box}`}
      fill="none"
      aria-hidden="true"
    >
      {icons[name].map((d) => (
        <path key={d} d={d} stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}
