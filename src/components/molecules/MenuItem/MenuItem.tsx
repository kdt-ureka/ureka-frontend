import type { ButtonHTMLAttributes } from 'react';
import { Icon } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import styles from './MenuItem.module.css';

export interface MenuItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 하나를 고르는 메뉴에서만 넘긴다. 생략하면 동작 항목(menuitem)이다. Figma의 Hover는 :hover로 처리한다 */
  selected?: boolean;
}

/** Figma Menu Item(7:2949). Default / Hover(surface/raised) / Selected(brand 글자 + 체크 16) */
export function MenuItem({ selected, className, type = 'button', children, ...rest }: MenuItemProps) {
  const a11y = selected === undefined ? { role: 'menuitem' } : { role: 'menuitemradio', 'aria-checked': selected };
  return (
    <button {...rest} {...a11y} type={type} className={cx(styles.item, selected && styles.selected, className)}>
      <span className={styles.label}>{children}</span>
      {selected && <Icon name="check" size="s" className={styles.check} />}
    </button>
  );
}
