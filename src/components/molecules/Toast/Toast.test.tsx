import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Toast, TOAST_DURATION_MS } from './Toast';

describe('Toast', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('4초 뒤 사라지고 onClose를 한 번 부른다', () => {
    const onClose = vi.fn();
    render(<Toast message="저장했어요" onClose={onClose} />);
    expect(screen.getByRole('status')).toHaveTextContent('저장했어요');
    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS - 1));
    expect(screen.getByRole('status')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole('status')).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Error는 alert로 읽히고, duration 0이면 사라지지 않는다', () => {
    render(<Toast message="실패했어요" type="error" duration={0} />);
    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS * 2));
    expect(screen.getByRole('alert')).toHaveTextContent('실패했어요');
  });
});
