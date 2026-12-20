import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import type { Persona } from '@/app/api/contract';
import { mockState } from '@/mocks/state';
import { asMember, renderApp, server, setupAppServer } from './app-helpers';
import { fail, ok } from './http-helpers';

setupAppServer();

const NOTICE = '현재 일부 추천 요청이 원활하지 않습니다';
const custom: Persona = {
  personaId: 'custom-1',
  type: 'CUSTOM',
  name: '나의 렉캉이',
  description: null,
  preferences: { genreIds: ['genre-romance', 'genre-comedy', 'genre-thriller'], ottProviderIds: ['netflix'], eraIds: [] },
};

function memberWithPersona() {
  asMember();
  mockState.customPersonas['mock-user'] = structuredClone(custom);
}

async function chatOnce(user: ReturnType<typeof renderApp>['user']) {
  await user.type(await screen.findByRole('textbox', { name: '메시지' }), '퇴근하고 볼 거');
  await user.click(screen.getByRole('button', { name: '보내기' }));
  await screen.findAllByRole('article');
}

describe('장애 공지 배너', () => {
  it('켜진 공지를 화면 상단에 보여 준다', async () => {
    renderApp('/');
    expect(await screen.findByRole('complementary', { name: '서비스 공지' })).toHaveTextContent(NOTICE);
  });

  it('공지가 없으면 나오지 않는다', async () => {
    server.use(http.get('*/api/admin/v1/public-notice', () => ok({ notice: null })));
    renderApp('/');
    await screen.findByRole('heading', { name: '오늘 뭘 볼지 고민된다면, 골라드릴게요.' });
    await waitFor(() => expect(screen.queryByRole('complementary', { name: '서비스 공지' })).not.toBeInTheDocument());
  });

  it('조회에 실패해도 사용자 화면은 그대로 동작한다', async () => {
    server.use(http.get('*/api/admin/v1/public-notice', () => fail(503, 'COMMON_SERVICE_UNAVAILABLE')));
    renderApp('/');
    expect(await screen.findByRole('heading', { name: '오늘 뭘 볼지 고민된다면, 골라드릴게요.' })).toBeInTheDocument();
    expect(screen.queryByRole('complementary', { name: '서비스 공지' })).not.toBeInTheDocument();
    expect(screen.queryByText('다시 시도')).not.toBeInTheDocument();
  });
});

describe('대화 삭제', () => {
  it('대화가 없으면 삭제 버튼이 없다', async () => {
    memberWithPersona();
    renderApp('/chat/custom-1');
    await screen.findByRole('textbox', { name: '메시지' });
    expect(screen.queryByRole('button', { name: '대화 삭제' })).not.toBeInTheDocument();
  });

  it('확인하면 대화를 지우고 페르소나는 남긴다', async () => {
    memberWithPersona();
    const { user } = renderApp('/chat/custom-1');
    await chatOnce(user);
    await user.click(await screen.findByRole('button', { name: '대화 삭제' }));
    const dialog = await screen.findByRole('dialog', { name: '채팅을 삭제할까요?' });
    await user.click(within(dialog).getByRole('button', { name: '채팅 삭제' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByText('오늘 볼 한 편, 같이 골라요')).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect(mockState.conversations).toHaveLength(0);
    expect(mockState.customPersonas['mock-user']).toBeDefined();
  });

  it('삭제에 실패하면 완료로 표시하지 않는다', async () => {
    server.use(http.delete('*/api/chat/v1/personas/:id/conversation', () => fail(409, 'CHAT_REQUEST_IN_PROGRESS')));
    memberWithPersona();
    const { user } = renderApp('/chat/custom-1');
    await chatOnce(user);
    await user.click(await screen.findByRole('button', { name: '대화 삭제' }));
    const dialog = await screen.findByRole('dialog', { name: '채팅을 삭제할까요?' });
    await user.click(within(dialog).getByRole('button', { name: '채팅 삭제' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('이전 질문에 답하는 중이에요');
    expect(mockState.conversations).toHaveLength(1);
  });
});

describe('시스템 페르소나 장르 추천', () => {
  const PATH = '/persona/system-rekkang/recommend';

  // #54: 진입 버튼은 숨겼지만 뺄지 옮길지 미결정이라 기존 주소는 그대로 연다
  it('진입은 숨겼지만 기존 주소로는 그대로 열린다', async () => {
    renderApp(PATH);
    expect(await screen.findByRole('heading', { name: '렉캉이에게 추천받기' })).toBeInTheDocument();
  });

  it('장르를 고르지 않으면 추천을 막는다', async () => {
    renderApp(PATH);
    expect(await screen.findByText('보고 싶은 장르를 3개 이상 골라주세요.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '추천받기' })).toBeDisabled();
  });

  it('장르로 3편을 받고 채팅과 다른 한도가 줄어든다', async () => {
    const { user } = renderApp(PATH);
    expect(await screen.findByText('3/3')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: /영화·드라마/ }));
    await user.click(await screen.findByRole('button', { name: '로맨스' }));
    await user.click(screen.getByRole('button', { name: '코미디' }));
    await user.click(screen.getByRole('button', { name: '스릴러' }));
    await user.click(screen.getByRole('button', { name: '추천받기' }));
    expect(await screen.findAllByRole('article')).toHaveLength(3);
    expect(await screen.findByText('2/3')).toBeInTheDocument();
  });

  it('다시 추천받으면 직전 추천을 넘겨 보낸다', async () => {
    const bodies: Array<Record<string, unknown>> = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith('/api/chat/v1/recommendations')) {
        bodies.push((await request.clone().json()) as Record<string, unknown>);
      }
    });
    const { user } = renderApp(PATH);
    await user.click(await screen.findByRole('button', { name: /영화·드라마/ }));
    await user.click(await screen.findByRole('button', { name: '로맨스' }));
    await user.click(screen.getByRole('button', { name: '코미디' }));
    await user.click(screen.getByRole('button', { name: '스릴러' }));
    await user.click(screen.getByRole('button', { name: '추천받기' }));
    await user.click(await screen.findByRole('button', { name: '다시 추천받기' }));
    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[0].previousRecommendationId).toBeUndefined();
    expect(bodies[1].previousRecommendationId).toEqual(expect.any(String));
    server.events.removeAllListeners();
  });

  it('한도를 다 쓰면 안내하고 막는다', async () => {
    mockState.genreQuotaUsed = { guest: 3 };
    renderApp(PATH);
    expect(await screen.findByText('오늘 장르 추천 횟수를 모두 사용했어요. 내일 다시 이용할 수 있어요.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '추천받기' })).toBeDisabled();
  });

  it('장르 목록을 못 읽으면 다시 시도를 안내한다', async () => {
    server.use(http.get('*/api/content/v1/catalogs', () => fail(500, 'INTERNAL_ERROR')));
    renderApp(PATH);
    expect(await screen.findByRole('button', { name: '다시 시도' }, { timeout: 4000 })).toBeInTheDocument();
  });
});

describe('인물의 작품 목록', () => {
  it('검색에서 인물을 고르면 작품 목록으로 간다', async () => {
    const { user, router } = renderApp('/search/results?q=김하늘');
    await user.click(await screen.findByRole('link', { name: /김하늘/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/people/person-kim'));
    expect(await screen.findByRole('heading', { name: '김하늘' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /동네 한 바퀴 식당/ })).toBeInTheDocument();
  });

  it('검색 탭으로 유형을 거른다', async () => {
    const { user } = renderApp('/search/results?q=김하늘');
    await user.click(await screen.findByRole('tab', { name: '감독' }));
    expect(await screen.findByText("'김하늘'의 검색 결과가 없어요")).toBeInTheDocument();
  });
});

describe('인기 검색어', () => {
  it('고르면 작품 상세가 아니라 검색 결과로 간다', async () => {
    const { user, router } = renderApp('/search');
    await user.click(await screen.findByRole('button', { name: /데드라인/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/search/results'));
    expect(router.state.location.search).toContain(encodeURIComponent('데드라인'));
  });

  it('조회에 실패하면 구역만 숨긴다', async () => {
    server.use(http.get('*/api/content/v1/popular-searches', () => fail(500, 'INTERNAL_ERROR')));
    renderApp('/search');
    expect(await screen.findByRole('searchbox', { name: '검색어' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /인기 검색어/ })).not.toBeInTheDocument();
  });
});

describe('마이페이지', () => {
  it('MYPAGE-004: 찜·평가 완료 탭을 고르면 시연 목록이 바뀌고, 평가 완료 더보기는 평가 완료 탭으로 간다 (#116)', async () => {
    asMember();
    const { user, router } = renderApp('/mypage');
    const wished = await screen.findByRole('tab', { name: /찜/ });
    expect(wished).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { name: '인터스텔라' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '더보기' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /평가 완료/ }));
    const panel = screen.getByRole('tabpanel');
    // PD 리뷰(#119): 평가 완료는 평가 화면과 같은 카드 4개(Figma 4813:34436), 총 편수 없음
    expect(within(panel).getAllByRole('article')).toHaveLength(4);
    expect(within(panel).getByText('데드라인')).toBeInTheDocument();
    expect(screen.queryByText(/^총 \d+편$/)).not.toBeInTheDocument();
    await user.click(within(panel).getByRole('button', { name: '데드라인 평가 수정' }));
    expect(within(panel).getByText('‘데드라인’')).toBeInTheDocument();
    await user.click(within(panel).getByRole('radio', { name: '2점' }));
    await user.click(within(panel).getByRole('button', { name: '저장' }));
    expect(within(panel).getByRole('img', { name: '별점 2.0점' })).toBeInTheDocument();
    await user.click(within(panel).getByRole('button', { name: '데드라인 평가 지우기' }));
    expect(within(panel).queryByText('데드라인')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '되돌리기' }));
    expect(within(panel).getByText('데드라인')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: '더보기' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/evaluation'));
    expect(router.state.location.search).toBe('?tab=completed');
    expect(await screen.findByRole('tab', { name: /평가 완료/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('MYPAGE-002: 마이페이지에서 이용 OTT를 고치지 않는다', async () => {
    memberWithPersona();
    renderApp('/mypage');
    expect(await screen.findByRole('heading', { name: '계정 설정' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '이용 OTT 저장' })).not.toBeInTheDocument();
  });
});

describe('약관 변경 안내', () => {
  const change = { termId: 'term-service', title: '서비스 이용약관', version: '1.1', changedAt: '2026-11-03T00:00:00+09:00' };

  it('기록이 없는 브라우저는 기준일 전의 변경을 띄우지 않는다', async () => {
    server.use(http.get('*/api/auth/v1/terms/changes', () => ok({ items: [change] })));
    asMember();
    renderApp('/mypage');
    await screen.findByRole('heading', { name: '계정 설정' });
    expect(screen.queryByRole('dialog', { name: '약관이 변경되었어요' })).not.toBeInTheDocument();
  });

  it('기록이 없는 브라우저도 기준일 뒤에 시행된 변경은 안내한다(배포가 먼저 끝난 뒤 처음 접속한 기존 회원)', async () => {
    const seen = vi.fn();
    const afterDeploy = { ...change, version: '4', changedAt: '2026-12-20T05:00:00Z' };
    server.use(
      http.get('*/api/auth/v1/terms/changes', ({ request }) => {
        seen(new URL(request.url).searchParams.get('after'));
        return ok({ items: [afterDeploy] });
      }),
    );
    expect(localStorage.getItem('ureka.termsSeenAt')).toBeNull();
    asMember();
    const { user } = renderApp('/mypage');
    const dialog = await screen.findByRole('dialog', { name: '약관이 변경되었어요' });
    expect(within(dialog).getByText('서비스 이용약관 4')).toBeInTheDocument();
    expect(seen).toHaveBeenCalledWith('2026-12-19T00:00:00Z');
    // 접속만으로 기준 시각을 지금으로 남기지 않는다. 확인해야 올라간다
    expect(localStorage.getItem('ureka.termsSeenAt')).toBeNull();
    await user.click(within(dialog).getByRole('button', { name: '확인' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(localStorage.getItem('ureka.termsSeenAt')).toBe(afterDeploy.changedAt);
  });

  it('시행 시각 뒤에 접속해 기준 시각을 남긴 회원도, 그보다 뒤에 올라간 안내(배포 시각)는 받는다', async () => {
    const deployedLater = { ...change, version: '4', changedAt: '2026-12-20T08:30:00Z' };
    server.use(http.get('*/api/auth/v1/terms/changes', () => ok({ items: [deployedLater] })));
    localStorage.setItem('ureka.termsSeenAt', '2026-12-20T00:30:00Z');
    asMember();
    renderApp('/mypage');
    expect(await screen.findByRole('dialog', { name: '약관이 변경되었어요' })).toBeInTheDocument();
  });

  it('마지막으로 본 뒤 바뀌었으면 안내하고 재동의는 받지 않는다', async () => {
    const seen = vi.fn();
    server.use(
      http.get('*/api/auth/v1/terms/changes', ({ request }) => {
        seen(new URL(request.url).searchParams.get('after'));
        return ok({ items: [change] });
      }),
    );
    localStorage.setItem('ureka.termsSeenAt', '2026-11-01T00:00:00+09:00');
    asMember();
    const { user } = renderApp('/mypage');
    const dialog = await screen.findByRole('dialog', { name: '약관이 변경되었어요' });
    expect(within(dialog).getByText(/서비스 이용약관/)).toBeInTheDocument();
    expect(within(dialog).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(seen).toHaveBeenCalledWith('2026-11-01T00:00:00+09:00');
    await user.click(within(dialog).getByRole('button', { name: '확인' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(localStorage.getItem('ureka.termsSeenAt')).toBe(change.changedAt);
  });
});

describe('시청처 선택', () => {
  it('시청처가 여러 곳이면 고른 곳으로 이동한다', async () => {
    const popup = { opener: {}, location: { href: '' }, close: vi.fn() };
    vi.spyOn(window, 'open').mockReturnValue(popup as unknown as Window);
    memberWithPersona();
    const { user } = renderApp('/chat/custom-1');
    await chatOnce(user);
    const card = (await screen.findAllByRole('article'))[0];
    await user.click(within(card).getByRole('button', { name: /보러 가기/ }));
    const dialog = await screen.findByRole('dialog', { name: 'OTT 보러 가기' });
    await user.click(within(dialog).getByRole('button', { name: /티빙/ }));
    await waitFor(() => expect(mockState.watched).toEqual([{ contentId: 'content-1', ottProviderId: 'tving', owner: 'mock-user' }]));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    vi.restoreAllMocks();
  });
});

describe('제외한 기능', () => {
  it('음성 입력과 찾기 문구를 보여 주지 않는다', async () => {
    asMember();
    renderApp('/chat/system-rekkang');
    await screen.findByRole('textbox', { name: '메시지' });
    expect(screen.queryByRole('button', { name: '음성 입력' })).not.toBeInTheDocument();
  });
});
