import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { endpoints } from '@/app/api/contract';
import { mockState } from '@/mocks/state';
import { asMember, renderApp, server, setupAppServer } from './app-helpers';

setupAppServer();

const serverError = () => HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'x', details: [] }, meta: {} }, { status: 500 });
const field = () => screen.findByRole('searchbox', { name: '검색어' });
const recent = (id: string, query: string) => ({ recentSearchId: id, query, searchedAt: '2026-11-04T00:00:00+09:00' });

describe('검색', () => {
  it('다른 유형 탭에서 새 검색어를 제출하면 전체 유형을 먼저 요청한다', async () => {
    const requestedTypes: Array<string | null> = [];
    const secondQuery = '새 검색어';
    server.use(
      http.get(`*${endpoints.search}`, ({ request }) => {
        const params = new URL(request.url).searchParams;
        if (params.get('q') === secondQuery) requestedTypes.push(params.get('type'));
        return HttpResponse.json({ data: { items: [], nextCursor: null } });
      }),
    );
    const { user } = renderApp('/search/results?q=데드라인');

    await user.click(await screen.findByRole('tab', { name: '배우' }));
    expect(screen.getByRole('tab', { name: '배우' })).toHaveAttribute('aria-selected', 'true');

    const input = await field();
    await user.clear(input);
    await user.type(input, `${secondQuery}{Enter}`);

    await waitFor(() => expect(requestedTypes).toEqual(['all']));
    expect(screen.getByRole('tab', { name: '전체' })).toHaveAttribute('aria-selected', 'true');
  });

  it('검색어를 다듬어 결과 화면으로 간다', async () => {
    const { user, router } = renderApp('/search');
    await user.type(await field(), ' 데드라인 {Enter}');
    await waitFor(() => expect(router.state.location.pathname).toBe('/search/results'));
    expect(new URLSearchParams(router.state.location.search).get('q')).toBe('데드라인');
    expect(await screen.findByRole('link', { name: /데드라인/ })).toHaveAttribute('href', '/contents/content-3');
  });

  it('빈 검색어는 실행하지 않는다', async () => {
    const { user, router } = renderApp('/search');
    await user.type(await field(), '   {Enter}');
    expect(await screen.findByText('검색어를 입력해 주세요.')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/search');
  });

  it('101자는 실행하지 않는다', async () => {
    const { user, router } = renderApp('/search');
    await user.click(await field());
    await user.paste('가'.repeat(101));
    await user.keyboard('{Enter}');
    expect(await screen.findByText('검색어는 100자 이하로 입력해 주세요.')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/search');
  });

  it('자연어 탐색은 AI 추천 진입으로 연결한다 (비회원은 로그인)', async () => {
    const { user, router } = renderApp('/search');
    await user.click(await screen.findByRole('button', { name: 'AI 페르소나에게 물어보기' }));
    await user.click(await screen.findByRole('button', { name: '물어보러 가기' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(router.state.location.state).toEqual({ from: '/persona' });
  });
});

describe('최근 검색어', () => {
  it('비회원은 저장 요청을 보내지 않고 영역도 없다', async () => {
    const onSave = vi.fn();
    server.use(http.post(`*${endpoints.recentSearches}`, () => (onSave(), serverError())));
    const { user, router } = renderApp('/search');
    await user.type(await field(), '데드라인{Enter}');
    await waitFor(() => expect(router.state.location.pathname).toBe('/search/results'));
    expect(onSave).not.toHaveBeenCalled();
    await router.navigate('/search');
    await field();
    expect(screen.queryByRole('heading', { name: '최근 검색어' })).not.toBeInTheDocument();
  });

  it('회원 검색은 저장하고 최신순으로 3개까지 보여준다', async () => {
    asMember();
    mockState.recentSearches['mock-user'] = [recent('r1', '하나'), recent('r2', '둘'), recent('r3', '셋')];
    const { user, router } = renderApp('/search');
    await screen.findByRole('button', { name: '하나' });
    await user.type(await field(), '넷{Enter}');
    await waitFor(() => expect(mockState.recentSearches['mock-user'].map((item) => item.query)).toEqual(['넷', '하나', '둘']));
    await router.navigate('/search');
    await screen.findByRole('button', { name: '넷' });
    expect(screen.queryByRole('button', { name: '셋' })).not.toBeInTheDocument();
  });

  it('최근 검색어를 고르면 재검색한다', async () => {
    asMember();
    mockState.recentSearches['mock-user'] = [recent('r1', '데드라인')];
    const { user, router } = renderApp('/search');
    await user.click(await screen.findByRole('button', { name: '데드라인' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/search/results'));
    expect(new URLSearchParams(router.state.location.search).get('q')).toBe('데드라인');
  });

  it('개별 삭제와 전체 삭제를 제공한다', async () => {
    asMember();
    mockState.recentSearches['mock-user'] = [recent('r1', '하나'), recent('r2', '둘')];
    const { user } = renderApp('/search');
    await user.click(await screen.findByRole('button', { name: '하나 삭제' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: '하나' })).not.toBeInTheDocument());
    expect(mockState.recentSearches['mock-user'].map((item) => item.query)).toEqual(['둘']);
    await user.click(screen.getByRole('button', { name: '전체 삭제' }));
    expect(await screen.findByText('최근 검색어가 없어요.')).toBeInTheDocument();
    expect(mockState.recentSearches['mock-user']).toEqual([]);
  });

  it('조회 실패는 빈 상태가 아니라 재시도로 보여준다', async () => {
    asMember();
    server.use(http.get(`*${endpoints.recentSearches}`, serverError));
    renderApp('/search');
    expect(await screen.findByRole('button', { name: '다시 시도' })).toBeInTheDocument();
    expect(screen.queryByText('최근 검색어가 없어요.')).not.toBeInTheDocument();
  });

  it('삭제 실패는 항목을 유지하고 안내한다', async () => {
    asMember();
    mockState.recentSearches['mock-user'] = [recent('r1', '하나')];
    server.use(http.delete('*/api/content/v1/users/me/recent-searches/:id', serverError));
    const { user } = renderApp('/search');
    await user.click(await screen.findByRole('button', { name: '하나 삭제' }));
    expect(await screen.findByText('삭제하지 못했어요. 다시 시도해 주세요.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '하나' })).toBeInTheDocument();
  });
});

describe('검색 결과', () => {
  it('결과가 없으면 빈 상태를 보여준다', async () => {
    renderApp('/search/results?q=없는작품');
    expect(await screen.findByText("'없는작품'의 검색 결과가 없어요")).toBeInTheDocument();
  });

  it('실패는 빈 결과로 바꾸지 않고 재시도한다', async () => {
    let failing = true;
    server.use(http.get(`*${endpoints.search}`, () => (failing ? serverError() : undefined)));
    const { user } = renderApp('/search/results?q=데드라인');
    await user.click(await screen.findByRole('button', { name: '다시 시도' }));
    expect(screen.queryByText(/검색 결과가 없어요/)).not.toBeInTheDocument();
    failing = false;
    await user.click(await screen.findByRole('button', { name: '다시 시도' }));
    expect(await screen.findByRole('link', { name: /데드라인/ })).toBeInTheDocument();
  });

  it('다음 쪽을 이어서 불러온다', async () => {
    const { user } = renderApp('/search/results?q=한');
    await screen.findAllByRole('listitem');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: '더 보기' }));
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(3));
    expect(screen.queryByRole('button', { name: '더 보기' })).not.toBeInTheDocument();
  });

  it('인물 결과는 이름과 구분을 보여주고 작품 목록으로 연결한다', async () => {
    renderApp('/search/results?q=정민호');
    const item = await screen.findByRole('listitem');
    expect(item).toHaveTextContent('정민호');
    expect(item).toHaveTextContent('감독');
    expect(within(item).getByRole('link')).toHaveAttribute('href', expect.stringContaining('/people/person-jung'));
  });

  it('잘못된 주소의 검색어는 요청하지 않고 안내한다', async () => {
    const onSearch = vi.fn();
    server.use(http.get(`*${endpoints.search}`, () => (onSearch(), serverError())));
    renderApp(`/search/results?q=${'a'.repeat(101)}`);
    expect(await screen.findByText('검색어는 100자 이하로 입력해 주세요.')).toBeInTheDocument();
    expect(onSearch).not.toHaveBeenCalled();
  });
});

describe('작품 상세', () => {
  it('기본 정보와 시청처, 반응 빈 상태를 보여준다', async () => {
    const { user } = renderApp('/contents/content-1');
    expect(await screen.findByRole('heading', { name: '동네 한 바퀴 식당' })).toBeInTheDocument();
    expect(screen.getByText('동네 한 바퀴 식당의 가상 줄거리입니다.')).toBeInTheDocument();
    // Figma CONTENT-001 메타 줄 · 작품 정보 표기
    expect(screen.getByText('2025 · 토크 · 12세 이상 · 28분')).toBeInTheDocument();
    expect(screen.getByText('정민호')).toBeInTheDocument();
    expect(screen.getByText('김하늘')).toBeInTheDocument();
    expect(screen.getByText('12세 이상 관람가')).toBeInTheDocument();
    expect(screen.getByText('2025년')).toBeInTheDocument();
    expect(screen.getByText('아직 반응 데이터가 없습니다')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '보러 가기' }));
    const dialog = await screen.findByRole('dialog', { name: 'OTT 보러 가기' });
    expect(within(dialog).getByRole('button', { name: '넷플릭스에서 보기' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: '티빙에서 보기' })).toBeInTheDocument();
  });

  it('값이 없으면 지어내지 않는다', async () => {
    renderApp('/contents/content-6');
    await screen.findByRole('heading', { name: '시간의 조각' });
    expect(screen.queryByText(/null|undefined/)).not.toBeInTheDocument();
    expect(screen.queryByText(/분$/)).not.toBeInTheDocument();
  });

  it('비회원이 보러 가기를 눌러도 비회원 토큰으로 기록한다', async () => {
    const popup = { opener: {} as unknown, location: { href: '' }, close: vi.fn() };
    const open = vi.spyOn(window, 'open').mockReturnValue(popup as unknown as Window);
    const { user } = renderApp('/contents/content-1');
    await user.click(await screen.findByRole('button', { name: '보러 가기' }));
    await user.click(await screen.findByRole('button', { name: '티빙에서 보기' }));
    await waitFor(() => expect(mockState.watched).toEqual([{ contentId: 'content-1', ottProviderId: 'tving', owner: 'guest' }]));
    open.mockRestore();
  });

  it('플랫폼 로고는 메타 아래 한 줄에 두고 보러 가기로 선택한 플랫폼에 이동한다 (#118 리뷰)', async () => {
    const popup = { opener: {} as unknown, location: { href: '' }, close: vi.fn() };
    const open = vi.spyOn(window, 'open').mockReturnValue(popup as unknown as Window);
    const { user } = renderApp('/contents/content-1');
    const watch = await screen.findByRole('button', { name: '보러 가기' });
    expect(watch.querySelectorAll('img')).toHaveLength(0);
    const logos = screen.getByText('시청 가능: 넷플릭스, 티빙').parentElement as HTMLElement;
    expect(Array.from(logos.querySelectorAll('img'), (image) => image.getAttribute('src'))).toEqual([
      '/assets/figma/onboarding/ott-netflix.png',
      '/assets/figma/onboarding/ott-tving.png',
    ]);
    expect(screen.getByRole('heading', { name: '동네 한 바퀴 식당' }).closest('header')).toContainElement(logos);
    await user.click(watch);
    const dialog = await screen.findByRole('dialog', { name: 'OTT 보러 가기' });
    await user.click(within(dialog).getByRole('button', { name: '넷플릭스에서 보기' }));
    await waitFor(() => expect(mockState.watched).toEqual([{ contentId: 'content-1', ottProviderId: 'netflix', owner: 'guest' }]));
    await waitFor(() => expect(popup.location.href).toMatch(/^https?:\/\//));
    expect(screen.queryByRole('dialog', { name: 'OTT 보러 가기' })).not.toBeInTheDocument();
    open.mockRestore();
  });

  it('지금 볼 수 없는 시청처 아이콘은 누를 수 없다', async () => {
    renderApp('/contents/content-6');
    expect(await screen.findByText('디즈니+')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '보러 가기' })).not.toBeInTheDocument();
  });

  it('시청처 링크가 없으면 링크 없이 안내한다', async () => {
    renderApp('/contents/content-6');
    expect(await screen.findByText('디즈니+')).toBeInTheDocument();
    expect(screen.getByText('지금은 이용할 수 없어요')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /보러 가기/ })).not.toBeInTheDocument();
  });

  it('시청처가 하나도 없으면 안내한다', async () => {
    renderApp('/contents/content-7');
    expect(await screen.findByText('시청처 정보가 없어요.')).toBeInTheDocument();
  });

  it('없는 작품은 찾을 수 없다고 안내한다', async () => {
    renderApp('/contents/nope');
    expect(await screen.findByText('작품을 찾을 수 없어요')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '다시 시도' })).not.toBeInTheDocument();
  });

  it('조회 실패는 재시도를 보여준다', async () => {
    server.use(http.get('*/api/content/v1/contents/:id', serverError));
    renderApp('/contents/content-1');
    expect(await screen.findByRole('button', { name: '다시 시도' })).toBeInTheDocument();
  });
});

describe('세션과 쿼리', () => {
  it('공개 화면은 복원이 끝나 회원이 되어도 로딩에 멈추지 않는다', async () => {
    asMember();
    renderApp('/contents/content-1');
    expect(await screen.findByRole('heading', { name: '동네 한 바퀴 식당' })).toBeInTheDocument();
  });
});

describe('검색 결과 다음 쪽 실패', () => {
  it('받은 결과를 지우지 않고 안내한다', async () => {
    let calls = 0;
    server.use(http.get(`*${endpoints.search}`, () => ((calls += 1), calls > 1 ? serverError() : undefined)));
    const { user } = renderApp('/search/results?q=한');
    await user.click(await screen.findByRole('button', { name: '더 보기' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('button', { name: '더 보기' })).toBeInTheDocument();
  });
});
