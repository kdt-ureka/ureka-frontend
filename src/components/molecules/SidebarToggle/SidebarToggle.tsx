import { IconButton, type IconButtonProps } from '@/components/atoms/IconButton';
import { cx } from '@/lib/cx';
import styles from './SidebarToggle.module.css';

export type SidebarToggleProps = Omit<IconButtonProps, 'icon' | 'label' | 'variant' | 'size'> & { label?: string };

/** Figma Sidebar Toggle (7:2681): 36×36, 아이콘 20, text/secondary */
export function SidebarToggle({ label = '사이드바 접기', className, ...rest }: SidebarToggleProps) {
  return <IconButton icon="sidebar" label={label} variant="ghost" size="s" className={cx(styles.toggle, className)} {...rest} />;
}
