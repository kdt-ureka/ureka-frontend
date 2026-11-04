import { useRef, type KeyboardEvent } from 'react';
import { TabItem } from '@/components/molecules/TabItem';
import styles from './TabList.module.css';

export interface TabListProps {
  label: string;
  tabs: Array<{ key: string; label: string }>;
  value: string;
  /** 주면 탭 id를 `{idPrefix}-tab-{key}`, 패널 id를 `{idPrefix}-panel-{key}`로 잡아 연결한다 */
  idPrefix?: string;
  onChange?: (key: string) => void;
}

/** TabItem의 role=tab에 필요한 부모와 키보드 동작을 맡는다 */
export function TabList({ label, tabs, value, idPrefix, onChange }: TabListProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const activeKey = tabs.some((tab) => tab.key === value) ? value : tabs[0]?.key;

  const handleKeyDown = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const nodes = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]') ?? []);
    const focused = nodes.indexOf(document.activeElement as HTMLElement);
    const from = focused === -1 ? tabs.findIndex((tab) => tab.key === activeKey) : focused;
    const next = (from + step + tabs.length) % tabs.length;
    onChange?.(tabs[next].key);
    nodes[next]?.focus();
  };

  return (
    <div ref={listRef} role="tablist" aria-label={label} className={styles.list} onKeyDown={handleKeyDown}>
      {tabs.map((tab) => (
        <TabItem
          key={tab.key}
          id={idPrefix && `${idPrefix}-tab-${tab.key}`}
          aria-controls={idPrefix && `${idPrefix}-panel-${tab.key}`}
          selected={tab.key === value}
          tabIndex={tab.key === activeKey ? 0 : -1}
          onClick={() => onChange?.(tab.key)}
        >
          {tab.label}
        </TabItem>
      ))}
    </div>
  );
}
