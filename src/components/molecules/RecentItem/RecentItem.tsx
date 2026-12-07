import { useEffect, useRef, useState, type Ref } from 'react';
import { Icon } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import styles from './RecentItem.module.css';

export interface RecentItemProps {
  label: string;
  /** Figma State=Active: 지금 보고 있는 대화 */
  active?: boolean;
  onSelect?: () => void;
  /** 넘기면 더보기 버튼(16px)을 보여준다. Figma는 Active에만 그렸고, 다른 항목은 마우스를 올리거나 포커스하면 보인다 */
  onMore?: () => void;
  /** 더보기 메뉴가 열려 있을 때 */
  menuOpen?: boolean;
  moreRef?: Ref<HTMLButtonElement>;
  /** 이름 수정 중: 제목 자리에 입력칸을 연다(ChatGPT처럼 목록 안에서 바로 고친다) */
  editing?: boolean;
  /** Enter나 입력칸 밖을 누르면 입력값을 넘긴다 */
  onRename?: (value: string) => void;
  /** Escape */
  onRenameCancel?: () => void;
}

/** Figma Recent Item(7:2847). 사이드바 ‘최근’ 대화 항목 · 한 줄 말줄임 · List Item(Trailing)과 같은 레이아웃 */
export function RecentItem({
  label,
  active = false,
  onSelect,
  onMore,
  menuOpen = false,
  moreRef,
  editing = false,
  onRename,
  onRenameCancel,
}: RecentItemProps) {
  return (
    <div className={cx(styles.item, active && styles.active, menuOpen && styles.menuOpen)}>
      {editing ? (
        <RenameInput label={label} onRename={onRename} onCancel={onRenameCancel} />
      ) : (
        <button type="button" className={styles.select} aria-current={active ? 'true' : undefined} onClick={onSelect}>
          {label}
        </button>
      )}
      {onMore && !editing && (
        <button
          ref={moreRef}
          type="button"
          className={styles.more}
          aria-label={`${label} 더보기`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={onMore}
        >
          <Icon name="more" size="s" />
        </button>
      )}
    </div>
  );
}

function RenameInput({ label, onRename, onCancel }: { label: string; onRename?: (value: string) => void; onCancel?: () => void }) {
  const [value, setValue] = useState(label);
  const inputRef = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);
  const finish = (save: boolean) => {
    if (done.current) return;
    done.current = true;
    if (save) onRename?.(value);
    else onCancel?.();
  };
  return (
    <input
      ref={inputRef}
      className={styles.input}
      aria-label="채팅방 이름"
      value={value}
      maxLength={60}
      onChange={(event) => setValue(event.target.value)}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Enter') {
          event.preventDefault();
          finish(true);
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          finish(false);
        }
      }}
      onBlur={() => finish(true)}
    />
  );
}
