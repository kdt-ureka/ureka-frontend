import type { ButtonHTMLAttributes } from 'react';
import { Icon } from '@/components/atoms/Icon';
import { ottName, OttLogo, type OttService } from '@/components/atoms/OttLogo';
import { cx } from '@/lib/cx';
import styles from './OttTile.module.css';

export type OttTileProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  layout?: 'vertical' | 'horizontal';
  selected?: boolean;
  /** 로고 자리에 넣을 그림(원형 40). 국가 국기 등 OTT가 아닌 타일에 쓴다 */
  image?: string;
  /** 로고 자리에 넣을 글자(원형 40, surface/raised). 국가 '기타' 타일의 '+' 등 */
  mark?: string;
  /** 고르지 않았을 때도 빈 배지(테두리 + 회색 체크)를 보인다(Figma REC_SETUP-005 국가 타일) */
  idleBadge?: boolean;
} & ({ service: OttService; label?: never } | { service?: never; label: string });

/** Figma OTT Tile (7:2906). Vertical(로고 52 위·이름 아래, 140 높이) / Horizontal(로고 40 왼쪽, 72 높이) */
export function OttTile({
  service,
  label,
  layout = 'vertical',
  selected = false,
  image,
  mark,
  idleBadge = false,
  className,
  type = 'button',
  ...rest
}: OttTileProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-pressed={selected}
      className={cx(styles.tile, styles[layout], selected && styles.selected, className)}
    >
      {service !== undefined && <OttLogo service={service} size="l" decorative className={styles.logo} />}
      {image && <img src={image} alt="" className={cx(styles.logo, styles.image)} />}
      {mark && (
        <span className={cx(styles.logo, styles.mark)} aria-hidden="true">
          {mark}
        </span>
      )}
      <span className={styles.name}>{service !== undefined ? ottName(service) : label}</span>
      {(selected || idleBadge) && (
        <span className={cx(styles.badge, !selected && styles.idleBadge)} aria-hidden="true">
          <Icon name="check" size="s" />
        </span>
      )}
    </button>
  );
}
