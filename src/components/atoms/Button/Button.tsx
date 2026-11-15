import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import { Icon, type IconName } from '../Icon';
import { Spinner } from '../Spinner';
import { VisuallyHidden } from '../VisuallyHidden';
import styles from './Button.module.css';

/** Figma Button의 Type. secondary = CTA 테두리 버튼, tertiary = 회색 채움 버튼 */
export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'ghost';
export type ButtonSize = 'l' | 'm' | 's';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leadingIcon?: IconName;
  trailingIcon?: IconName;
  /** Figma State=Loading. 스피너만 보이고 클릭을 막는다 */
  loading?: boolean;
  /** Figma Width=Fill. 부모 너비를 꽉 채운다 */
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'm',
  leadingIcon,
  trailingIcon,
  loading = false,
  fullWidth = false,
  disabled,
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(styles.button, styles[variant], styles[size], fullWidth && styles.fill, loading && styles.loading, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <>
          <VisuallyHidden>{children}</VisuallyHidden>
          <span className={styles.spinner} aria-hidden="true">
            <Spinner size={size === 'l' ? 'm' : 's'} />
          </span>
        </>
      ) : (
        <>
          {leadingIcon && <Icon name={leadingIcon} size="m" />}
          {children}
          {trailingIcon && <Icon name={trailingIcon} size="m" />}
        </>
      )}
    </button>
  );
}

export interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leadingIcon?: IconName;
  trailingIcon?: IconName;
  fullWidth?: boolean;
}

/** 외부로 나가는 링크를 버튼 모양으로 보여준다. 동작이 이동이면 button 대신 쓴다 */
export function ButtonLink({
  variant = 'primary',
  size = 'm',
  leadingIcon,
  trailingIcon,
  fullWidth = false,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <a className={cx(styles.button, styles.link, styles[variant], styles[size], fullWidth && styles.fill, className)} {...rest}>
      {leadingIcon && <Icon name={leadingIcon} size="m" />}
      {children}
      {trailingIcon && <Icon name={trailingIcon} size="m" />}
    </a>
  );
}
