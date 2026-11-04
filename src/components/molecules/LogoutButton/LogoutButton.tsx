import { IconButton, type IconButtonProps } from '@/components/atoms/IconButton';

export type LogoutButtonProps = Omit<IconButtonProps, 'icon' | 'label'>;

export function LogoutButton(props: LogoutButtonProps) {
  return <IconButton icon="logout" label="로그아웃" size="s" {...props} />;
}
