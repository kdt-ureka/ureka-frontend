import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SearchBar } from './SearchBar';

describe('SearchBar', () => {
  it('엔터와 검색 버튼으로 앞뒤 공백을 지운 검색어를 보낸다', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    render(<SearchBar onSearch={onSearch} />);
    await user.type(screen.getByRole('searchbox', { name: '검색어' }), '  인터스텔라 {Enter}');
    await user.click(screen.getByRole('button', { name: '검색' }));
    expect(onSearch.mock.calls).toEqual([['인터스텔라'], ['인터스텔라']]);
  });
});
