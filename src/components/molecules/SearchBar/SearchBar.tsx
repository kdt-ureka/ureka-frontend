import { forwardRef, type FormEvent, type InputHTMLAttributes } from 'react';
import { Icon } from '@/components/atoms/Icon';
import { cx } from '@/lib/cx';
import styles from './SearchBar.module.css';

export interface SearchBarProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> {
  /** 앞쪽 영문 라벨 (Figma: Search). 빈 문자열이면 라벨과 구분선 없이 그린다 */
  label?: string;
  /** 검색 버튼 이름 (스크린리더용) */
  submitLabel?: string;
  /** Figma State=Focused 모양을 포커스 없이 보여 줄 때만 쓴다 (스토리·시안 비교용) */
  focused?: boolean;
  /** 엔터나 검색 버튼으로 제출할 때 입력값을 받는다 */
  onSearch?: (value: string) => void;
}

/** Figma Search Bar(271:170). 테두리·Search 라벨·아이콘 brand/primary. State: Default · Focused · Filled */
export const SearchBar = forwardRef<HTMLInputElement, SearchBarProps>(function SearchBar(
  {
    label = 'Search',
    submitLabel = '검색',
    focused = false,
    onSearch,
    className,
    placeholder = '제목, 감독, 배우를 검색해 보세요',
    'aria-label': ariaLabel = '검색어',
    ...rest
  },
  ref,
) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem('q');
    if (input instanceof HTMLInputElement) onSearch?.(input.value.trim());
  };
  return (
    <form role="search" className={cx(styles.bar, focused && styles.focused, className)} onSubmit={handleSubmit}>
      {label && (
        <>
          <span className={styles.label} aria-hidden="true">
            {label}
          </span>
          <span className={styles.divider} aria-hidden="true" />
        </>
      )}
      <input name="q" {...rest} ref={ref} type="search" className={styles.input} placeholder={placeholder} aria-label={ariaLabel} />
      {focused && <span className={styles.caret} aria-hidden="true" />}
      <button type="submit" className={styles.submit} aria-label={submitLabel}>
        <Icon name="search" size="l" className={styles.icon} />
      </button>
    </form>
  );
});
