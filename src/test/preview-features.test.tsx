import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { asMember, renderApp, setupAppServer } from './app-helpers';

vi.mock('@/app/previewFeatures', () => ({
  PREVIEW_FEATURES: false,
  previewRoutes: [],
  HomeWatchConfirm: null,
  MyPageDiscovered: null,
  ContentPreviewSections: null,
}));

vi.mock('@/app/adminFeatures', () => ({ adminRoutes: [] }));

setupAppServer();

describe('운영 빌드의 이후 버전 기능', () => {
  it('SHORT-001: 비회원은 시연 기능을 꺼도 사이드바에서 숏츠를 볼 수 있다', async () => {
    const { user, router } = renderApp('/');
    await user.click(await screen.findByRole('button', { name: '숏츠' }));
    expect(await screen.findByRole('heading', { name: '숏츠' })).toBeInTheDocument();
    expect(await screen.findByText(/이 작품은 여기서 재생할 예고편이 없어요/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '다음 숏츠' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/shorts');
  });

  it('EVAL-002: 회원은 시연 기능을 꺼도 평가 화면에 들어간다', async () => {
    asMember();
    renderApp('/evaluation');
    expect(await screen.findByRole('heading', { name: '평가' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '평가 대기 4' })).toBeInTheDocument();
  });

  it('SHORT-001, EVAL-002: 시연 기능을 꺼도 사이드바에 숏츠와 평가가 있다', async () => {
    renderApp('/');
    expect(await screen.findByRole('button', { name: '검색' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '숏츠' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '평가' })).toBeInTheDocument();
  });

  it('HOME-002, HOME-003: 홈에 실제 Top 10과 에디터 추천 카드가 보인다', async () => {
    renderApp('/');
    expect(await screen.findByRole('heading', { name: 'Top 10' })).toBeInTheDocument();
    // 예전 시연 화면의 고정 작품과 OTT 탭은 남아 있지 않다
    expect(screen.queryByText('인터스텔라')).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'OTT 플랫폼' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: '에디터의 모먼트' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '8편 보기' })).toBeInTheDocument();
  });

  it('MYPAGE-004: 마이페이지에 활동 통계가 있고 이용 OTT 수정과 알림 설정은 없다', async () => {
    asMember();
    renderApp('/mypage');
    expect(await screen.findByRole('heading', { name: '계정 설정' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '내가 발견한 작품들' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /찜한 작품/ })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: '이용 OTT' })).not.toBeInTheDocument();
    expect(screen.queryByText('알림 설정')).not.toBeInTheDocument();
  });

  it('SEARCH-003: 검색 화면에 가짜 인기 검색어가 없다', async () => {
    renderApp('/search');
    expect(await screen.findByRole('button', { name: 'AI 페르소나에게 물어보기' })).toBeInTheDocument();
    expect(screen.queryByText('한밤의 스탠드업')).not.toBeInTheDocument();
  });

  it('CONTENT-002: 작품 상세에 가짜 회차와 유사 작품이 없고 별점 남기기는 있다', async () => {
    renderApp('/contents/content-1');
    expect(await screen.findByRole('heading', { name: '줄거리' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: '회차' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: '비슷한 콘텐츠 추천' })).not.toBeInTheDocument();
    expect(screen.getByText('이 작품 보셨나요?')).toBeInTheDocument();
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
