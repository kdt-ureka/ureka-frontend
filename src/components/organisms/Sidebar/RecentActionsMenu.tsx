import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Icon, type IconName } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import styles from './RecentActionsMenu.module.css';

export type RecentAction = 'pin' | 'rename' | 'delete';

const ACTIONS: ReadonlyArray<{ key: RecentAction; label: string; icon: IconName }> = [
  { key: 'pin', label: '고정', icon: 'pin' },
  { key: 'rename', label: '채팅방 이름 수정', icon: 'refresh' },
  { key: 'delete', label: '채팅 삭제', icon: 'trash' },
];

/** Figma 4285:34320: 항목 오른쪽 끝에서 메뉴까지 11px, 메뉴 위쪽은 항목 위쪽보다 56px 위 */
const GAP = 11;
const ABOVE = 56;
const EDGE = 8;

export interface RecentActionsMenuProps {
  /** 메뉴를 연 더보기 버튼. 위치는 이 버튼이 든 대화 항목을 기준으로 잡는다 */
  anchorRef: RefObject<HTMLElement>;
  label: string;
  /** 넘기지 않은 동작은 누를 수 없다(채팅 고정은 화면이 정해지지 않았다) */
  onAction: (action: RecentAction) => void;
  enabled: readonly RecentAction[];
  onClose: () => void;
}

/** Figma REC-001 · 최근 대화 더보기 메뉴(4616:25093): 고정 · 채팅방 이름 수정 · 채팅 삭제 */
export function RecentActionsMenu({ anchorRef, label, onAction, enabled, onClose }: RecentActionsMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    const place = () => {
      const anchor = anchorRef.current?.parentElement ?? anchorRef.current;
      const menu = menuRef.current;
      if (!anchor || !menu) return;
      const item = anchor.getBoundingClientRect();
      const height = menu.offsetHeight;
      const top = Math.min(Math.max(EDGE, item.top - ABOVE), window.innerHeight - height - EDGE);
      setPosition({ top, left: item.right + GAP });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [anchorRef]);

  useEffect(() => {
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')?.focus();
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || anchorRef.current?.contains(target)) return;
      onClose();
    };
    const closeOnScroll = (event: Event) => {
      if (!menuRef.current?.contains(event.target as Node)) onClose();
    };
    document.addEventListener('pointerdown', closeOutside);
    window.addEventListener('scroll', closeOnScroll, true);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      window.removeEventListener('scroll', closeOnScroll, true);
    };
  }, [anchorRef, onClose]);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') event.preventDefault();
      onClose();
      anchorRef.current?.focus();
      return;
    }
    const nodes = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const current = nodes.indexOf(document.activeElement as HTMLElement);
    const targets: Record<string, number> = {
      ArrowDown: (current + 1) % nodes.length,
      ArrowUp: (current - 1 + nodes.length) % nodes.length,
      Home: 0,
      End: nodes.length - 1,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    nodes[targets[event.key]]?.focus();
  };

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label={`${label} 메뉴`}
      className={styles.menu}
      style={position ? { top: position.top, left: position.left } : { visibility: 'hidden' }}
      onKeyDown={handleKeyDown}
    >
      {ACTIONS.map((action) => {
        const disabled = !enabled.includes(action.key);
        return (
          <button
            key={action.key}
            type="button"
            role="menuitem"
            tabIndex={-1}
            aria-disabled={disabled || undefined}
            className={cx(styles.item, action.key === 'delete' && styles.danger)}
            onClick={disabled ? undefined : () => onAction(action.key)}
          >
            <Icon name={action.icon} size="s" className={styles.icon} />
            <span className={styles.label}>{action.label}</span>
          </button>
        );
      })}
    </div>,
    document.body,
  );
}
