import { IconButton, type IconButtonProps } from '@/components/atoms/IconButton';
import { cx } from '@/lib/cx';
import styles from './LogoutButton.module.css';

export type LogoutButtonProps = Omit<IconButtonProps, 'icon' | 'label' | 'variant' | 'size'>;

/** Figma Logout Button (7:2683): 36×36, 아이콘 20, text/secondary */
export function LogoutButton({ className, ...rest }: LogoutButtonProps) {
  return <IconButton icon="logout" label="로그아웃" variant="ghost" size="s" className={cx(styles.logout, className)} {...rest} />;
}
