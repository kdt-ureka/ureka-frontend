import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp, setupAppServer } from './app-helpers';

setupAppServer();

const COPYRIGHT = '© 2026 ureka. All rights reserved.';

describe('#77 · 메인 홈 푸터', () => {
  it('홈 하단에 저작권 문구와 테마 전환 버튼이 있다', async () => {
    renderApp('/');
    expect(await screen.findByText(COPYRIGHT)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '라이트 모드로 전환' })).toBeInTheDocument();
  });

  it('테마 버튼을 누르면 라이트·다크가 바뀌고 저장된다', async () => {
    renderApp('/');
    fireEvent.click(await screen.findByRole('button', { name: '라이트 모드로 전환' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('ureka-theme')).toBe('light');

    fireEvent.click(screen.getByRole('button', { name: '다크 모드로 전환' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('ureka-theme')).toBe('dark');
  });

  it('저작권 문구를 4번 누르면 홈에 머물고, 5번째에 관리자 로그인으로 간다', async () => {
    const { router } = renderApp('/');
    const copyright = await screen.findByText(COPYRIGHT);
    for (let i = 0; i < 4; i += 1) fireEvent.click(copyright);
    expect(router.state.location.pathname).toBe('/');

    fireEvent.click(copyright);
    expect(router.state.location.pathname).toBe('/admin/login');
  });

  it('다른 화면에는 푸터가 없다', async () => {
    renderApp('/search');
    await screen.findByRole('main');
    expect(screen.queryByText(COPYRIGHT)).not.toBeInTheDocument();
  });
});
