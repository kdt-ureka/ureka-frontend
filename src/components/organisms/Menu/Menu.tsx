import { useRef, type KeyboardEvent } from 'react';
import { MenuItem } from '@/components/molecules/MenuItem';
import styles from './Menu.module.css';

export interface MenuProps {
  label: string;
  items: Array<{ key: string; label: string }>;
  /** 정렬처럼 하나를 고르는 메뉴에서 쓴다. 이름 변경 같은 동작 메뉴면 생략한다 */
  value?: string;
  onSelect?: (key: string) => void;
  /** Escape나 Tab으로 벗어날 때. 트리거로 포커스를 돌려주는 일은 호출자가 맡는다 */
  onClose?: () => void;
}

/** MenuItem의 role에 필요한 부모와 키보드 동작을 맡는다 */
export function Menu({ label, items, value, onSelect, onClose }: MenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' || event.key === 'Tab') {
      onClose?.();
      return;
    }
    const nodes = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? []);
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

  const activeKey = items.some((item) => item.key === value) ? value : items[0]?.key;

  return (
    <div ref={menuRef} role="menu" aria-label={label} className={styles.menu} onKeyDown={handleKeyDown}>
      {items.map((item) => (
        <MenuItem
          key={item.key}
          selected={value === undefined ? undefined : item.key === value}
          tabIndex={item.key === activeKey ? 0 : -1}
          onClick={() => onSelect?.(item.key)}
        >
          {item.label}
        </MenuItem>
      ))}
    </div>
  );
}
