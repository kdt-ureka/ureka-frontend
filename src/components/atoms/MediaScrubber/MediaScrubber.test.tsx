import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MediaScrubber } from './MediaScrubber';

describe('MediaScrubber', () => {
  it('방향키·Home·End로 위치를 옮긴다', () => {
    const onSeek = vi.fn();
    render(<MediaScrubber value={50} onSeek={onSeek} />);
    const slider = screen.getByRole('slider', { name: '재생 위치' });
    expect(slider).toHaveAttribute('aria-valuenow', '50');
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    fireEvent.keyDown(slider, { key: 'ArrowLeft' });
    fireEvent.keyDown(slider, { key: 'Home' });
    fireEvent.keyDown(slider, { key: 'End' });
    expect(onSeek.mock.calls.map(([value]) => value)).toEqual([55, 45, 0, 100]);
  });

  it('onSeek가 없으면 보기 전용이라 키를 무시한다', () => {
    render(<MediaScrubber value={120} />);
    const slider = screen.getByRole('slider');
    expect(slider).toHaveAttribute('aria-valuenow', '100');
    expect(slider).toHaveAttribute('aria-readonly', 'true');
  });
});
