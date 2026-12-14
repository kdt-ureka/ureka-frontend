import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react';
import { cx } from '@/lib/cx';
import styles from './Dialog.module.css';

export interface DialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** 패널에 덧붙일 클래스. 특정 모달(OTT 보러 가기 등)이 제목 정렬·크기를 바꿀 때 쓴다 */
  className?: string;
  /** 배경에 덧붙일 클래스. 사이드바를 빼고 본문 영역만 덮을 때 쓴다(채팅 삭제) */
  backdropClassName?: string;
  /** 열 때 포커스를 둘 곳. 기본은 첫 입력·버튼, 'panel'은 창 자체(입력칸을 바로 활성화하지 않을 때) */
  initialFocus?: 'first' | 'panel';
}

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), summary, [tabindex="0"]';

/** Figma Modal(radius/modal) 모양의 팝업. 약관과 확인 창에 쓴다. 열려 있는 동안 포커스를 안에 두고 닫히면 돌려준다 */
export function Dialog({ open, title, onClose, children, className, backdropClassName, initialFocus = 'first' }: DialogProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const first = initialFocus === 'first' ? panelRef.current?.querySelector<HTMLElement>(FOCUSABLE) : null;
    (first ?? panelRef.current)?.focus();
    return () => previous?.focus();
  }, [open, initialFocus]);

  // 버튼이 비활성화되면 포커스가 body로 빠진다. 패널이 아니라 문서에서 받아야 그때도 키가 동작한다
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      const nodes = Array.from(panel?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      const outside = !nodes.includes(active as HTMLElement);
      if (event.shiftKey && (outside || active === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (outside || active === last)) {
        event.preventDefault();
        first.focus();
      }
    };
    const keepFocusInside = ({ target }: FocusEvent) => {
      const panel = panelRef.current;
      if (panel && target instanceof Node && !panel.contains(target)) panel.focus();
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('focusin', keepFocusInside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('focusin', keepFocusInside);
    };
  }, [open]);

  if (!open) return null;

  /** 배경을 눌러도 포커스가 패널을 벗어나지 않게 한다 */
  const holdFocus = (event: MouseEvent) => {
    if (event.target === event.currentTarget) event.preventDefault();
  };

  return (
    <div className={cx(styles.backdrop, backdropClassName)} onMouseDown={holdFocus}>
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className={cx(styles.panel, className)}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}
