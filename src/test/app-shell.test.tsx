import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { activityStore, recordWatch } from '@/app/activity';
import { endpoints } from '@/app/api/contract';
import { StateView } from '@/components/molecules';
import { Dialog } from '@/components/organisms';
import { bootstrapStore } from '@/app/sessionBootstrap';
import { asMember, renderApp, server, setupAppServer } from './app-helpers';

setupAppServer();

const refreshFailure = (status: number, code: string) =>
  http.post(`*${endpoints.tokenRefresh}`, () => HttpResponse.json({ error: { code, message: 'x', details: [] }, meta: {} }, { status }));

describe('세션 복원과 인증 가드', () => {
  it('복원이 끝날 때까지 회원 화면을 로그인으로 보내지 않는다', async () => {
    asMember();
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    server.use(
      http.post(`*${endpoints.tokenRefresh}`, async () => {
        await gate;
        return HttpResponse.json({ data: { accessToken: 'mock-access-token', expiresAt: 'x' }, meta: {} });
      }),
    );
    const { router } = renderApp('/mypage');
    expect(await screen.findByRole('status', { name: '불러오는 중' })).toBeInTheDocument();
    await delay(30);
    expect(router.state.location.pathname).toBe('/mypage');
    release();
    expect(await screen.findByRole('heading', { name: '마이페이지' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/mypage');
  });

  it('비회원이 회원 화면에 들어가면 로그인으로 보낸다', async () => {
    const { router } = renderApp('/mypage');
    expect(await screen.findByRole('heading', { name: '시작하기' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });

  it('인증 서버 장애는 비로그인으로 단정하지 않고 재시도를 안내한다', async () => {
    server.use(refreshFailure(503, 'COMMON_SERVICE_UNAVAILABLE'));
    const { router } = renderApp('/mypage');
    expect(await screen.findByRole('alert')).toHaveTextContent('로그인 상태를 확인하지 못했어요');
    expect(screen.getByRole('button', { name: '다시 시도' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/mypage');
  });

  it('로그인한 회원은 로그인 화면 대신 홈으로 간다', async () => {
    asMember();
    const { router } = renderApp('/login');
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });
});

describe('앱 뼈대', () => {
  it('비회원 사이드바에는 마이페이지 메뉴가 없고 로그인 버튼이 있다', async () => {
    renderApp('/');
    const menu = await screen.findByRole('navigation', { name: '주 메뉴' });
    expect(await screen.findByRole('link', { name: '로그인' })).toBeInTheDocument();
    expect(within(menu).getByRole('button', { name: '검색' })).toBeInTheDocument();
    expect(within(menu).queryByRole('button', { name: '마이페이지' })).toBeNull();
  });

  it('회원 사이드바에는 마이페이지 메뉴가 있다', async () => {
    asMember();
    renderApp('/');
    const menu = await screen.findByRole('navigation', { name: '주 메뉴' });
    expect(await within(menu).findByRole('button', { name: '마이페이지' })).toBeInTheDocument();
  });

  it('비회원이 홈 CTA를 누르면 선택 화면 없이 로그인으로 안내한다', async () => {
    const { user, router } = renderApp('/');
    expect(await screen.findByRole('heading', { name: '오늘 뭐 볼지, 고르기 어렵다면' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '추천받기' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(router.state.location.state).toEqual({ from: '/persona' });
  });

  it('홈 Top 10은 서버가 준 작품을 보여 주고 작품 상세로 이동한다', async () => {
    const { user, router } = renderApp('/');
    expect(await screen.findByRole('heading', { name: 'Top 10' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'OTT 플랫폼' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /동네 한 바퀴 식당/ })).toHaveAttribute('href', '/contents/content-1');

    await user.click(screen.getByRole('link', { name: /오늘은 한끼만 먹어라/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/contents/content-2'));
    expect(await screen.findByRole('heading', { name: '오늘은 한끼만 먹어라' })).toBeInTheDocument();
  });

  it('홈 Top 10은 가로 Carousel의 처음과 마지막 화살표 상태를 유지한다', async () => {
    const { user } = renderApp('/');
    const previous = await screen.findByRole('button', { name: 'Top 10 이전 작품' });
    const next = screen.getByRole('button', { name: 'Top 10 다음 작품' });
    expect(previous).toBeDisabled();
    expect(next).not.toBeDisabled();
    await user.click(next);
    expect(previous).not.toBeDisabled();
    expect(next).toBeDisabled();
  });

  it('에디터 모먼트 카드는 큐레이션 화면 대신 임시 안내를 보여준다', async () => {
    const { user, router } = renderApp('/');
    const second = await screen.findByRole('link', { name: '6편 보기' });
    await user.click(second);
    expect(await screen.findByRole('status')).toHaveTextContent('한 화 안에 이야기가 닫히는 시리즈 큐레이션은 준비 중입니다.');
    expect(router.state.location.pathname).toBe('/');
  });

  it('NOTI-002: 회원이 보러 가기를 누른 작품이 없으면 홈에 평가 요청 배너가 없다', async () => {
    asMember();
    renderApp('/');
    await screen.findByRole('heading', { name: 'Top 10' });
    expect(screen.queryByRole('region', { name: '시청 확인' })).not.toBeInTheDocument();
  });

  it('NOTI-002: 회원 홈에는 보러 가기를 누른 작품의 평가 요청 배너가 있고 닫을 수 있다', async () => {
    asMember();
    act(() => recordWatch({ contentId: 'c-1', title: '출근은 내일', posterUrl: null, releaseYear: 2025 }));
    const { user } = renderApp('/');
    const banner = await screen.findByRole('region', { name: '시청 확인' });
    expect(banner).toHaveTextContent('오늘 본 ‘출근은 내일’ 보셨어요?');
    await user.click(within(banner).getByRole('button', { name: '닫기' }));
    expect(screen.queryByRole('region', { name: '시청 확인' })).not.toBeInTheDocument();
  });

  it('NOTI-002: 배너를 닫아도 평가 대기에 남고, 안 봤어요는 평가 요청을 지운다', async () => {
    asMember();
    // 같은 밀리초에 기록하면 순서가 정해지지 않으므로 시각을 나눠 넣는다. 데드라인이 가장 최근이다
    const now = Date.now();
    act(() =>
      activityStore.setState({
        watched: {
          'c-1': { contentId: 'c-1', title: '출근은 내일', posterUrl: null, releaseYear: 2025, at: now - 1000 },
          'c-2': { contentId: 'c-2', title: '데드라인', posterUrl: null, releaseYear: 2024, at: now },
        },
      }),
    );
    const { user, router } = renderApp('/');
    let banner = await screen.findByRole('region', { name: '시청 확인' });
    expect(banner).toHaveTextContent('‘데드라인’');
    await user.click(within(banner).getByRole('button', { name: '닫기' }));
    // 닫아도 되돌리기로 다시 띄운다
    await user.click(screen.getByRole('button', { name: '되돌리기' }));
    banner = await screen.findByRole('region', { name: '시청 확인' });
    expect(banner).toHaveTextContent('‘데드라인’');
    await user.click(within(banner).getByRole('button', { name: '닫기' }));
    banner = await screen.findByRole('region', { name: '시청 확인' });
    expect(banner).toHaveTextContent('‘출근은 내일’');
    await user.click(within(banner).getByRole('button', { name: '안 봤어요' }));
    expect(screen.queryByRole('region', { name: '시청 확인' })).not.toBeInTheDocument();
    await act(() => router.navigate('/evaluation'));
    expect(await screen.findByRole('tab', { name: '평가 대기 1' })).toBeInTheDocument();
    expect(screen.getByText(/‘데드라인’ 어땠어요\?/)).toBeInTheDocument();
  });

  it('비회원 홈에는 시청 확인 배너가 없다', async () => {
    renderApp('/');
    await screen.findByRole('heading', { name: 'Top 10' });
    await waitFor(() => expect(bootstrapStore.getState().status).toBe('ready'));
    expect(screen.queryByRole('region', { name: '시청 확인' })).not.toBeInTheDocument();
  });

  it('사이드바 메뉴로 이동하고 현재 위치를 표시한다', async () => {
    const { user, router } = renderApp('/');
    const nav = await screen.findByRole('navigation', { name: '주 메뉴' });
    await user.click(within(nav).getByRole('button', { name: '검색' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/search'));
    expect(within(nav).getByRole('button', { name: '검색' })).toHaveAttribute('aria-current', 'page');
  });

  it('회원은 사이드바에 프로필과 로그아웃이 보인다', async () => {
    asMember();
    renderApp('/');
    expect(await screen.findByRole('button', { name: '로그아웃' })).toBeInTheDocument();
    expect(screen.getAllByText('규').length).toBeGreaterThan(0);
  });

  it('비회원은 사이드바에 프로필이 없다', async () => {
    renderApp('/');
    await screen.findByRole('navigation', { name: '주 메뉴' });
    await waitFor(() => expect(bootstrapStore.getState().status).toBe('ready'));
    expect(screen.queryByRole('button', { name: '로그아웃' })).not.toBeInTheDocument();
  });

  it('없는 경로는 안내를 보여주고 홈으로 돌아갈 수 있다', async () => {
    const { user, router } = renderApp('/nope');
    expect(await screen.findByText('페이지를 찾을 수 없어요')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '홈으로' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });
});

describe('공통 상태 표시', () => {
  it('오류는 alert로 알리고 재시도 동작을 실행한다', async () => {
    const onAction = vi.fn();
    render(<StateView kind="error" title="실패했어요" actionLabel="다시 시도" onAction={onAction} />);
    expect(screen.getByRole('alert')).toHaveTextContent('실패했어요');
    await userEvent.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(onAction).toHaveBeenCalledOnce();
  });

  it('빈 상태는 경고로 읽히지 않는다', () => {
    render(<StateView kind="empty" title="없어요" />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('없어요')).toBeInTheDocument();
  });

  it('로딩은 상태 표시로 읽힌다', () => {
    render(<StateView kind="loading" />);
    expect(screen.getByRole('status', { name: '불러오는 중' })).toBeInTheDocument();
  });
});

describe('Dialog', () => {
  it('Escape로 닫고 열기 전 포커스로 돌아간다', async () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <>
        <button>열기</button>
        <Dialog open={false} title="약관" onClose={onClose}>
          <button>안쪽</button>
        </Dialog>
      </>,
    );
    screen.getByRole('button', { name: '열기' }).focus();
    const tree = (open: boolean) => (
      <>
        <button>열기</button>
        <Dialog open={open} title="약관" onClose={onClose}>
          <button>안쪽</button>
        </Dialog>
      </>
    );
    rerender(tree(true));
    const dialog = screen.getByRole('dialog', { name: '약관' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.contains(document.activeElement)).toBe(true);
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
    rerender(tree(false));
    expect(screen.getByRole('button', { name: '열기' })).toHaveFocus();
  });

  it('Tab은 안에서만 돈다', async () => {
    render(
      <Dialog open title="약관" onClose={() => {}}>
        <button>첫째</button>
        <button>둘째</button>
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog');
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    expect(dialog.contains(document.activeElement)).toBe(true);
  });
});
