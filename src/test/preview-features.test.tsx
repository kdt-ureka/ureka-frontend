import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { endpoints } from '@/app/api/contract';
import { asMember, renderApp, server, setupAppServer } from './app-helpers';

vi.mock('@/app/previewFeatures', () => ({
  PREVIEW_FEATURES: false,
  previewRoutes: [],
  HomePreviewSections: null,
  MyPageDiscovered: null,
  ContentPreviewSections: null,
}));

vi.mock('@/app/adminFeatures', () => ({ adminRoutes: [] }));

setupAppServer();

describe('운영 빌드의 이후 버전 기능', () => {
  it('관리자 라우트가 꺼져 있으면 ADMIN 회원도 관리자 링크가 없다', async () => {
    asMember();
    const accessToken = `header.${btoa(JSON.stringify({ typ: 'access', exp: Date.now() / 1000 + 900, roles: ['ADMIN'] }))}.signature`;
    server.use(http.post(`*${endpoints.tokenRefresh}`, () => HttpResponse.json({ data: { accessToken }, meta: {} })));
    renderApp('/mypage');
    await screen.findByRole('heading', { name: '계정 설정' });
    expect(screen.queryByRole('link', { name: '관리자' })).not.toBeInTheDocument();
  });

  it('SHORT-001, EVAL-002: 숏츠와 평가 주소는 없는 페이지다', async () => {
    asMember();
    const first = renderApp('/shorts');
    expect(await screen.findByText('페이지를 찾을 수 없어요')).toBeInTheDocument();
    first.unmount();
    renderApp('/evaluation');
    expect(await screen.findByText('페이지를 찾을 수 없어요')).toBeInTheDocument();
  });

  it('SHORT-001, EVAL-002: 사이드바에 숏츠와 평가가 없다', async () => {
    renderApp('/');
    expect(await screen.findByRole('button', { name: '검색' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '숏츠' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '평가' })).not.toBeInTheDocument();
  });

  it('HOME-002, HOME-003: 홈의 Top 10은 실제 작품만 보여 주고 에디터 추천은 없다', async () => {
    renderApp('/');
    expect(await screen.findByRole('heading', { name: 'Top 10' })).toBeInTheDocument();
    // 예전 시연 화면의 고정 작품과 OTT 탭은 남아 있지 않다
    expect(screen.queryByText('인터스텔라')).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'OTT 플랫폼' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: '에디터의 모먼트' })).not.toBeInTheDocument();
  });

  it('MYPAGE-004: 마이페이지에 가짜 활동 통계와 작품 목록이 없다', async () => {
    asMember();
    renderApp('/mypage');
    expect(await screen.findByRole('heading', { name: '계정 설정' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: '내가 발견한 작품들' })).not.toBeInTheDocument();
    expect(screen.queryByText('알림 설정')).not.toBeInTheDocument();
  });

  it('SEARCH-003: 검색 화면에 가짜 인기 검색어가 없다', async () => {
    renderApp('/search');
    expect(await screen.findByRole('button', { name: 'AI 페르소나에게 물어보기' })).toBeInTheDocument();
    expect(screen.queryByText('한밤의 스탠드업')).not.toBeInTheDocument();
  });

  it('CONTENT-002: 작품 상세에 가짜 회차, 유사 작품, 평가 표시가 없다', async () => {
    renderApp('/contents/content-1');
    expect(await screen.findByRole('heading', { name: '줄거리' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: '회차' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: '비슷한 콘텐츠 추천' })).not.toBeInTheDocument();
    expect(screen.queryByText('이 작품 보셨나요?')).not.toBeInTheDocument();
  });

  it('관리자 콘솔 주소는 없는 페이지다', async () => {
    asMember();
    renderApp('/admin/alerts');
    expect(await screen.findByText('페이지를 찾을 수 없어요')).toBeInTheDocument();
  });

  it('AUTH-004: 소셜 로그인 없이 로그인 입력을 바로 보여주고 가입으로 갈 수 있다', async () => {
    const { user, router } = renderApp('/login');
    expect(await screen.findByLabelText(/아이디 또는 이메일/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '카카오 로그인' })).not.toBeInTheDocument();
    expect(screen.queryByText('소셜 로그인으로 돌아가기')).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: '회원가입' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/signup'));
  });
});
