import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { endpoints } from '@/app/api/contract';
import { fail, ok } from '@/mocks/handlers';
import { contents } from '@/mocks/data';
import { mockState } from '@/mocks/state';
import { describe, expect, it, vi } from 'vitest';
import { watchedLabel } from '@/features/evaluation/EvaluationPage';
import { asMember, renderApp, server, setupAppServer } from './app-helpers';

setupAppServer();

const title = '동네 한 바퀴 식당';
const clickedAt = '2026-12-02T00:00:00+09:00';
const contentId = 'content-1';

function seedEligible() {
  asMember();
  mockState.ratingClicks['mock-user'] = { [contentId]: clickedAt };
}

function seedCompleted() {
  asMember();
  mockState.ratings['mock-user'] = {
    [contentId]: { contentId, rating: 4, reviewText: '기존 한줄평', createdAt: clickedAt, updatedAt: clickedAt },
  };
}

describe('숏츠와 평가 화면', () => {
  it('비회원도 숏츠 주소에서 발견으로 이동하고 예고편을 넘길 수 있다', async () => {
    const { user, router } = renderApp('/shorts');
    expect(await screen.findByRole('heading', { name: '취향의 발견' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/discover');
    // PD 리뷰(#112): 재생 버튼 없이 바로 영상(소리 없이 자동 재생)
    expect(screen.queryByRole('button', { name: '오만과 편견 예고편 재생' })).not.toBeInTheDocument();
    expect(screen.getByTitle('오만과 편견 예고편')).toHaveAttribute(
      'src',
      expect.stringMatching(/youtube-nocookie\.com\/embed\/Ur_DIHs92NM\?autoplay=1&mute=1/),
    );
    await user.click(screen.getByRole('button', { name: '다음 예고편' }));
    expect(screen.queryByTitle('오만과 편견 예고편')).not.toBeInTheDocument();
    expect(screen.getByTitle('화양연화 예고편')).toHaveAttribute('src', expect.stringContaining('embed/WJj9-t2A-_o'));
  });

  it('아티클을 조회순으로 정렬하고 관련 작품 상세 및 찜을 쓸 수 있다', async () => {
    const { user, router } = renderApp('/discover');
    const articles = await screen.findByRole('region', { name: '아티클' });
    await user.click(within(articles).getByRole('button', { name: '최신순' }));
    await user.click(within(articles).getByRole('menuitemradio', { name: '조회순' }));
    expect(within(articles).getAllByRole('link')[0]).toHaveTextContent('좋아한다는 말보다 오래 남는 영화들');
    await user.click(within(articles).getAllByRole('link')[0]);
    const save = await screen.findByRole('button', { name: '화양연화 찜' });
    await user.click(save);
    expect(save).toHaveAttribute('aria-pressed', 'true');
    await user.click(await screen.findByRole('link', { name: '화양연화 작품 상세보기' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/contents/editorial-mood'));
  });

  it('평가 대기 카드는 접힌 상태로 시작하고, 펼쳐 평가를 작성하면 완료 목록으로 이동한다', async () => {
    seedEligible();
    const { user } = renderApp('/evaluation');
    expect(await screen.findByRole('heading', { name: '평가' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /평가 대기/ })).toHaveAttribute('aria-selected', 'true');
    await screen.findByRole('button', { name: `${title} 평가 펼치기` });
    const panel = within(screen.getByRole('tabpanel'));
    expect(panel.getAllByRole('button', { expanded: false, name: /평가 펼치기/ })).toHaveLength(panel.getAllByRole('article').length);
    expect(panel.queryByRole('textbox', { name: '리뷰' })).not.toBeInTheDocument();
    await user.click(panel.getByRole('button', { name: `${title} 평가 펼치기` }));
    await user.click(screen.getByRole('radio', { name: '4점' }));
    await user.type(screen.getByRole('textbox', { name: '리뷰' }), '좋았어요');
    await user.click(screen.getByRole('button', { name: '게시하기' }));
    expect(await screen.findByRole('tab', { name: /평가 완료/ })).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByText('“좋았어요”')).toBeInTheDocument();
  });

  it('평가 완료 목록의 정렬 메뉴를 연다', async () => {
    asMember();
    const { user } = renderApp('/evaluation');
    await screen.findByRole('heading', { name: '평가' });
    await user.click(screen.getByRole('tab', { name: /평가 완료/ }));
    await user.click(screen.getByRole('button', { name: '작성순' }));
    expect(screen.getByRole('menu')).toHaveTextContent('내 별점 높은순');
    // PD 리뷰(#105): 신작순과 총 편수는 뺐다
    expect(screen.queryByRole('menuitemradio', { name: '신작순' })).not.toBeInTheDocument();
    expect(screen.queryByText(/^총 \d+편$/)).not.toBeInTheDocument();
  });

  it('평가 완료 카드를 수정하면 별점과 리뷰를 바꾸고 취소하면 그대로 둔다', async () => {
    seedCompleted();
    const { user } = renderApp('/evaluation');
    await screen.findByRole('heading', { name: '평가' });
    await user.click(screen.getByRole('tab', { name: /평가 완료/ }));
    await user.click(await screen.findByRole('button', { name: `${title} 평가 수정` }));
    await user.click(screen.getByRole('button', { name: '취소' }));
    const card = () => screen.getByRole('button', { name: `${title} 평가 수정` }).closest('article') as HTMLElement;
    expect(within(card()).getByRole('img', { name: '별점 4.0점' })).toBeInTheDocument();

    await user.click(await screen.findByRole('button', { name: `${title} 평가 수정` }));
    await user.click(screen.getByRole('radio', { name: '2점' }));
    const review = screen.getByRole('textbox', { name: '리뷰' });
    await user.clear(review);
    await user.type(review, '다시 보니 평범했어요');
    await user.click(screen.getByRole('button', { name: '저장' }));
    expect(await screen.findByText('“다시 보니 평범했어요”')).toBeInTheDocument();
    expect(within(card()).getByRole('img', { name: '별점 2.0점' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '저장' })).not.toBeInTheDocument();
  });

  it('숨긴 평가 카드를 되돌리기로 다시 표시한다', async () => {
    seedEligible();
    const { user } = renderApp('/evaluation');
    await screen.findByRole('heading', { name: '평가' });
    await user.click(await screen.findByRole('button', { name: `${title} 평가 요청 닫기` }));
    expect(screen.getByRole('tab', { name: '평가 대기 0' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(`‘${title}’ 평가 요청을 지웠어요`);
    await user.click(screen.getByRole('button', { name: '되돌리기' }));
    expect(screen.getByRole('tab', { name: '평가 대기 1' })).toBeInTheDocument();
  });

  it('빈 첫 배치의 커서를 그대로 보내고 뒤 배치의 평가 가능 작품을 보여 준다', async () => {
    asMember();
    const cursor = 'opaque+/=';
    const cursors: Array<string | null> = [];
    server.use(
      http.get(`*${endpoints.ratingEligibleContents}`, ({ request }) => {
        const received = new URL(request.url).searchParams.get('cursor');
        cursors.push(received);
        return received === null
          ? ok({ items: [], nextCursor: cursor })
          : ok({
              items: [{ contentId, firstClickedAt: clickedAt, content: { title, posterUrl: null, releaseDate: null } }],
              nextCursor: null,
            });
      }),
    );
    renderApp('/evaluation');
    await screen.findByRole('button', { name: `${title} 평가 펼치기` });
    expect(cursors).toEqual([null, cursor]);
  });

  it('목록 503을 빈 화면과 구분하고 재시도하면 조회한다', async () => {
    seedEligible();
    server.use(http.get(`*${endpoints.ratingEligibleContents}`, () => fail(503, 'COMMON_SERVICE_UNAVAILABLE')));
    const { user } = renderApp('/evaluation');
    expect(await screen.findByRole('alert')).toHaveTextContent('잠시 후 다시 시도');
    expect(screen.queryByText('평가할 수 있는 작품이 아직 없어요.')).not.toBeInTheDocument();
    server.resetHandlers();
    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    await screen.findByRole('button', { name: `${title} 평가 펼치기` });
  });

  it('별점만 고치면 한줄평을 유지하고 내용을 지우면 null 저장으로 삭제한다', async () => {
    seedCompleted();
    const { user } = renderApp('/evaluation');
    await user.click(await screen.findByRole('tab', { name: /평가 완료/ }));
    await user.click(await screen.findByRole('button', { name: `${title} 평가 수정` }));
    await user.click(screen.getByRole('radio', { name: '2점' }));
    await user.click(screen.getByRole('button', { name: '저장' }));
    await screen.findByRole('img', { name: '별점 2.0점' });
    expect(screen.getByText('“기존 한줄평”')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: `${title} 평가 수정` }));
    await user.clear(screen.getByRole('textbox', { name: '리뷰' }));
    await user.click(screen.getByRole('button', { name: '저장' }));
    await screen.findByRole('button', { name: `${title} 평가 수정` });
    expect(mockState.ratings['mock-user'][contentId].reviewText).toBeNull();
  });

  it('추천 카드의 보러 가기로 자격을 얻고 반 별점을 저장한다', async () => {
    asMember();
    const [content] = contents;
    const personaId = 'custom-1';
    const recommendationId = 'test-recommendation';
    mockState.customPersonas['mock-user'] = { personaId, type: 'CUSTOM', name: '테스트', description: null, preferences: null };
    mockState.recommendationRuns[recommendationId] = { owner: 'mock-user', contentIds: [contentId] };
    mockState.conversations.push({
      conversationId: 'c1',
      personaId,
      personaType: 'CUSTOM',
      lastMessageAt: clickedAt,
      updatedAt: clickedAt,
      owner: 'mock-user',
      messages: [
        {
          messageId: 'answer',
          role: 'ASSISTANT',
          status: 'COMPLETED',
          text: '추천드려요',
          createdAt: clickedAt,
          recommendation: {
            recommendationId,
            personaId,
            createdAt: clickedAt,
            shortage: false,
            aiGenerated: true,
            items: [{ content, reason: '이유', watchProviders: content.watchProviders, externalRating: null }],
          },
        },
      ],
    });
    const windowStub = { opener: null, location: { href: '' }, close: vi.fn() };
    const open = vi.spyOn(window, 'open').mockReturnValue(windowStub as unknown as Window);
    try {
      const { user, router } = renderApp('/chat/custom-1');
      await user.click(await screen.findByRole('button', { name: '보러 가기' }));
      await user.click(await screen.findByRole('button', { name: '넷플릭스에서 보기' }));
      await waitFor(() => expect(windowStub.location.href).toBe('https://example.com/watch/netflix'));
      expect(mockState.ratingClicks['mock-user'][contentId]).toBeDefined();
      await router.navigate('/evaluation');
      await user.click(await screen.findByRole('button', { name: `${title} 평가 펼치기` }));
      await user.click(screen.getByRole('radio', { name: '4점' }));
      await user.keyboard('{ArrowRight}');
      await user.click(screen.getByRole('button', { name: '게시하기' }));
      await screen.findByRole('img', { name: '별점 4.5점' });
      expect(mockState.ratings['mock-user'][contentId]).toMatchObject({ rating: 4.5, reviewText: null });
      await user.click(screen.getByRole('tab', { name: /평가 대기/ }));
      await screen.findByText('평가할 수 있는 작품이 아직 없어요.');
    } finally {
      open.mockRestore();
    }
  });

  it('저장 자격이 사라지면 이유를 표시하고 입력을 유지한다', async () => {
    seedEligible();
    server.use(http.put(`*${endpoints.myRating(contentId)}`, () => fail(403, 'CONTENT_RATING_NOT_ELIGIBLE')));
    const { user } = renderApp('/evaluation');
    await user.click(await screen.findByRole('button', { name: `${title} 평가 펼치기` }));
    await user.click(screen.getByRole('radio', { name: '4점' }));
    await user.type(screen.getByRole('textbox', { name: '리뷰' }), '좋았어요');
    await user.click(screen.getByRole('button', { name: '게시하기' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('추천받아 보러 간 기록이 없는 작품');
    expect(screen.getByRole('textbox', { name: '리뷰' })).toHaveValue('좋았어요');
  });
});

describe('평가 대기 제목의 언제 본 문구', () => {
  it('최종 시안처럼 보러 간 날부터 지난 날 수로 고른다(서울 날짜 기준)', () => {
    const now = new Date('2026-12-09T09:00:00+09:00');
    expect(watchedLabel('2026-12-09T00:10:00+09:00', now)).toBe('오늘 본');
    expect(watchedLabel('2026-12-08T23:50:00+09:00', now)).toBe('어제 본');
    expect(watchedLabel('2026-12-05T12:00:00+09:00', now)).toBe('4일 전 본');
    expect(watchedLabel('2026-12-01T12:00:00+09:00', now)).toBe('지난주 본');
    expect(watchedLabel('2026-11-24T12:00:00+09:00', now)).toBe('2주 전 본');
  });
});
