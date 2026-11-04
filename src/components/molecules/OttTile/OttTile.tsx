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

export function OttTile({ service, layout = 'vertical', selected = false, className, type = 'button', ...rest }: OttTileProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-pressed={selected}
      className={cx(styles.tile, styles[layout], selected && styles.selected, className)}
    >
      <OttLogo service={service} size="l" decorative className={layout === 'horizontal' ? styles.tileLogo : undefined} />
      <span>{ottName(service)}</span>
      {selected && (
        <span className={styles.badge} aria-hidden="true">
          <Icon name="check" size="s" />
        </span>
      )}
    </button>
  );
}
