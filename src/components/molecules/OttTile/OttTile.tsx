import type { ButtonHTMLAttributes } from 'react';
import { Icon } from '@/components/atoms/Icon';
import { ottName, OttLogo, type OttService } from '@/components/atoms/OttLogo';
import { cx } from '@/lib/cx';
import styles from './OttTile.module.css';

export interface OttTileProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  service: OttService;
  layout?: 'vertical' | 'horizontal';
  selected?: boolean;
}

/** Figma OTT Tile (7:2906). Vertical(로고 52 위·이름 아래, 140 높이) / Horizontal(로고 40 왼쪽, 72 높이) */
export function OttTile({ service, layout = 'vertical', selected = false, className, type = 'button', ...rest }: OttTileProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-pressed={selected}
      className={cx(styles.tile, styles[layout], selected && styles.selected, className)}
    >
      <OttLogo service={service} size="l" decorative className={styles.logo} />
      <span className={styles.name}>{ottName(service)}</span>
      {selected && (
        <span className={styles.badge} aria-hidden="true">
          <Icon name="check" size="s" />
        </span>
      )}
    </button>
  );
}
