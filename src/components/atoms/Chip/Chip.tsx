import type { ButtonHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import { Icon, type IconName } from '../Icon';
import { OttLogo, type OttService } from '../OttLogo';
import { VisuallyHidden } from '../VisuallyHidden';
import styles from './Chip.module.css';

export type ChipSize = 'l' | 'm' | 's';

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * Figma State. `selected`와 `active`는 같은 모양(Figma Active)이다.
   * `excluded`는 Figma에 없는 코드 전용 상태(채팅 화면의 제외 칩)다.
   * Figma Disabled는 `disabled` 속성으로 표현한다. Pressed는 :active 스타일로 처리한다.
   */
  state?: 'default' | 'selected' | 'active' | 'excluded';
  size?: ChipSize;
  /** Figma Leading=Logo. OTT 로고 18px. leadingIcon과 함께 쓰지 않는다 */
  ott?: OttService;
  /** Figma Leading=Icon. true면 기본 아이콘(sparkle) */
  leadingIcon?: IconName | boolean;
  /** Figma Trailing Icon. true면 기본 아이콘(close) */
  trailingIcon?: IconName | boolean;
  /** 선택됐을 때 앞에 체크 아이콘을 붙인다(leadingIcon="check"와 같다) */
  showCheck?: boolean;
}

function iconOf(value: IconName | boolean | undefined, fallback: IconName): IconName | undefined {
  if (value === true) return fallback;
  return value || undefined;
}

export function Chip({
  state = 'default',
  size = 'm',
  ott,
  leadingIcon,
  trailingIcon,
  showCheck = false,
  className,
  type = 'button',
  children,
  ...rest
}: ChipProps) {
  const pressed = state === 'selected' || state === 'active';
  const leading = showCheck && pressed ? 'check' : iconOf(leadingIcon, 'sparkle');
  const trailing = iconOf(trailingIcon, 'close');
  return (
    <button
      {...rest}
      type={type}
      aria-pressed={pressed}
      className={cx(styles.chip, styles[size], pressed ? styles.active : styles[state], className)}
    >
      {ott ? <OttLogo service={ott} size="s" decorative /> : leading && <Icon name={leading} size="m" />}
      <span className={styles.label}>{children}</span>
      {trailing && <Icon name={trailing} size="m" />}
      {state === 'excluded' && (
        <>
          {' '}
          <VisuallyHidden>제외됨</VisuallyHidden>
        </>
      )}
    </button>
  );
}
