import { IconButton, type IconButtonProps } from '@/components/atoms/IconButton';

export type SidebarToggleProps = Omit<IconButtonProps, 'icon' | 'label'> & { label?: string };

export function SidebarToggle({ label = '사이드바 접기', ...rest }: SidebarToggleProps) {
  return <IconButton icon="sidebar" label={label} size="s" {...rest} />;
}
