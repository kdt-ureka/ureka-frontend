import type { ButtonHTMLAttributes } from 'react';
import { Icon } from '@/components/atoms/Icon';
import { ottName, OttLogo, type OttService } from '@/components/atoms/OttLogo';
import { cx } from '@/lib/cx';
import styles from './OttTile.module.css';

export type OttTileProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  layout?: 'vertical' | 'horizontal';
  selected?: boolean;
} & ({ service: OttService; label?: never } | { service?: never; label: string });

/** Figma OTT Tile (7:2906). Vertical(로고 52 위·이름 아래, 140 높이) / Horizontal(로고 40 왼쪽, 72 높이) */
export function OttTile({ service, label, layout = 'vertical', selected = false, className, type = 'button', ...rest }: OttTileProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-pressed={selected}
      className={cx(styles.tile, styles[layout], selected && styles.selected, className)}
    >
      {service !== undefined && <OttLogo service={service} size="l" decorative className={styles.logo} />}
      <span className={styles.name}>{service !== undefined ? ottName(service) : label}</span>
      {selected && (
        <span className={styles.badge} aria-hidden="true">
          <Icon name="check" size="s" />
        </span>
      )}
    </button>
  );
}
