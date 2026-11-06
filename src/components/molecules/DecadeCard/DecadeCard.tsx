import type { ButtonHTMLAttributes } from 'react';
import { Icon } from '@/components/atoms/Icon';
import { Poster } from '@/components/atoms/Poster';
import { cx } from '@/lib/cx';
import styles from './DecadeCard.module.css';

export interface DecadeCardProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'title'> {
  title: string;
  examples: string;
  posters?: [string?, string?];
  selected?: boolean;
}

export function DecadeCard({ title, examples, posters = [], selected = false, className, type = 'button', ...rest }: DecadeCardProps) {
  const yearTitle = /^(\d{4})(년대)$/.exec(title);
  return (
    <button {...rest} type={type} aria-pressed={selected} className={cx(styles.card, selected && styles.selected, className)}>
      <span className={styles.text}>
        <span className={styles.titleRow}>
          {selected && (
            <span className={styles.badge} aria-hidden="true">
              <Icon name="check" size="s" />
            </span>
          )}
          <span className={styles.title}>
            {yearTitle ? (
              <>
                <span className={styles.year}>{yearTitle[1]}</span>
                {yearTitle[2]}
              </>
            ) : (
              title
            )}
          </span>
        </span>
        <span className={styles.examples}>{examples}</span>
      </span>
      <span className={styles.posters}>
        <Poster src={posters[0]} alt="" loading="eager" />
        <Poster src={posters[1]} alt="" loading="eager" />
      </span>
    </button>
  );
}
