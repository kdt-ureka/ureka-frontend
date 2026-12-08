import { Icon } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import type { CheckboxFieldProps } from '../CheckboxField';
import styles from './AgreementItem.module.css';

export interface AgreementItemProps extends CheckboxFieldProps {
  /** Figma Show Link. 주소(linkHref)도 있어야 보인다 */
  linkLabel?: string;
  linkHref?: string;
  /** 주소 대신 화면 안에서 열 때 (약관 모달). linkHref가 없을 때만 쓴다 */
  onLinkClick?: () => void;
  /** '보기' 링크의 스크린리더 이름 */
  linkAriaLabel?: string;
}

/** Figma Agreement Item (7:2826). 체크 아이콘 + 약관 이름(Body/15) + 오른쪽 '보기' 링크 */
export function AgreementItem({ label, linkLabel, linkHref, onLinkClick, linkAriaLabel, checked = false, onCheckedChange, className, ...rest }: AgreementItemProps) {
  return (
    <div className={cx(styles.item, checked && styles.checked, className)}>
      <label className={styles.control}>
        <input
          type="checkbox"
          className={styles.input}
          checked={checked}
          onChange={(event) => onCheckedChange?.(event.target.checked)}
          {...rest}
        />
        <Icon name="check" size="m" className={styles.check} />
        <span className={styles.label}>{label}</span>
      </label>
      {linkLabel && linkHref && (
        <a className={styles.link} href={linkHref} target="_blank" rel="noreferrer" aria-label={linkAriaLabel}>
          {linkLabel}
        </a>
      )}
      {linkLabel && !linkHref && onLinkClick && (
        <button type="button" className={cx(styles.link, styles.linkButton)} aria-label={linkAriaLabel} onClick={onLinkClick}>
          {linkLabel}
        </button>
      )}
    </div>
  );
}
