import { Icon } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import type { CheckboxFieldProps } from '../CheckboxField';
import styles from './AgreementItem.module.css';

export interface AgreementItemProps extends CheckboxFieldProps {
  /** Figma Show Link. 주소(linkHref)도 있어야 보인다 */
  linkLabel?: string;
  linkHref?: string;
}

/** Figma Agreement Item (7:2826). 체크 아이콘 + 약관 이름(Body/15) + 오른쪽 '보기' 링크 */
export function AgreementItem({ label, linkLabel, linkHref, checked = false, onCheckedChange, className, ...rest }: AgreementItemProps) {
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
        <a className={styles.link} href={linkHref}>
          {linkLabel}
        </a>
      )}
    </div>
  );
}
