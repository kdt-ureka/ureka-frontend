import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { asMember, renderApp, setupAppServer } from './app-helpers';

// 관리자 화면은 실제 라우트를 쓰고, 시연용 화면만 끈 조합이다.
vi.mock('@/app/previewFeatures', () => ({
  PREVIEW_FEATURES: false,
  previewRoutes: [],
  HomeWatchConfirm: null,
  MyPageDiscovered: null,
  ContentPreviewSections: null,
}));

setupAppServer();

describe('관리자 화면과 시연 화면의 분리', () => {
  it('시연 기능이 꺼져 있어도 관리자 장애 화면을 연다', async () => {
    asMember();
    renderApp('/admin/incidents');
    expect(await screen.findByRole('button', { name: '장애 등록' })).toBeInTheDocument();
    expect(screen.queryByText('페이지를 찾을 수 없어요')).not.toBeInTheDocument();
  });

  it('시연 기능이 꺼져 있어도 회원은 평가 화면을 연다', async () => {
    asMember();
    renderApp('/evaluation');
    expect(await screen.findByRole('heading', { name: '평가' })).toBeInTheDocument();
  });

  it('관리자 화면이 켜져 있어도 비회원은 로그인으로 보낸다', async () => {
    const { router } = renderApp('/admin/incidents');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  });
});
