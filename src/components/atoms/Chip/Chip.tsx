import type { ButtonHTMLAttributes } from 'react';
import { Icon } from '../Icon';
import { cx } from '@/lib/cx';
import { OttLogo, type OttService } from '../OttLogo';
import { VisuallyHidden } from '../VisuallyHidden';
import styles from './Chip.module.css';

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Figma의 Pressed는 :active 스타일로 처리한다 */
  state?: 'default' | 'selected' | 'excluded';
  size?: 'l' | 'm' | 's';
  ott?: OttService;
  showCheck?: boolean;
}

export function Chip({ state = 'default', size = 'm', ott, showCheck = false, className, type = 'button', children, ...rest }: ChipProps) {
  return (
    <button {...rest} type={type} aria-pressed={state === 'selected'} className={cx(styles.chip, styles[state], styles[size], className)}>
      {showCheck && state === 'selected' && <Icon name="check" size="s" className={styles.check} />}
      {ott && <OttLogo service={ott} size="s" decorative />}
      {children}
      {state === 'excluded' && (
        <>
          {' '}
          <VisuallyHidden>제외됨</VisuallyHidden>
        </>
      )}
    </button>
  );
}
