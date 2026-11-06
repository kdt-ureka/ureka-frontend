import type { AnchorHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import styles from './TextLink.module.css';

export interface TextLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  tone?: 'default' | 'brand';
}

export function TextLink({ tone = 'default', className, ...rest }: TextLinkProps) {
  return <a className={cx(styles.link, styles[tone], className)} {...rest} />;
}
