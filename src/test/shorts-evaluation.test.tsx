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
    expect(await screen.findByTitle('오만과 편견 예고편')).toHaveAttribute(
      'src',
      expect.stringMatching(/youtube-nocookie\.com\/embed\/Ur_DIHs92NM\?autoplay=1&mute=1/),
    );
    await user.click(screen.getByRole('button', { name: '다음 예고편' }));
    expect(screen.queryByTitle('오만과 편견 예고편')).not.toBeInTheDocument();
    expect(await screen.findByTitle('화양연화 예고편')).toHaveAttribute('src', expect.stringContaining('embed/WJj9-t2A-_o'));
  });

  it('고정 예고편과 인기작 중 청소년 관람불가 작품을 모두 건너뛴다', async () => {
    const pride = { ...contents[0], contentId: 'test-pride', title: '오만과 편견', releaseYear: 2005, certification: '청소년 관람불가' };
    const mood = { ...contents[0], contentId: 'test-mood', title: '화양연화', releaseYear: 2000, certification: '12', video: null };
    server.use(
      http.get('*/api/content/v1/search', ({ request }) => {
        const work = [pride, mood].find(({ title }) => title === new URL(request.url).searchParams.get('q'));
        return ok({ items: work ? [{ type: 'CONTENT', id: work.contentId, title: work.title }] : [], nextCursor: null });
      }),
      http.get(`*${endpoints.content(pride.contentId)}`, () => ok({ content: pride })),
      http.get(`*${endpoints.content(mood.contentId)}`, () => ok({ content: mood })),
      http.get(`*${endpoints.topContents}`, () =>
        ok({ items: [{ rank: 1, content: { ...contents[0], title: '관람불가 인기작', certification: '19' } }] }),
      ),
    );
    renderApp('/discover');
    expect(await screen.findByTitle('화양연화 예고편')).toBeInTheDocument();
    expect(screen.queryByTitle('오만과 편견 예고편')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: '관람불가 인기작' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '다음 예고편' })).toBeDisabled();
  });

  it.each([
    ['로 앤 오더: 성범죄전담반', null],
    ['로 앤 오더: 성범죄전담수사반', null],
    ['로앤오더 SVU', 'Law & Order: Special Victims Unit'],
  ])('%s은 인기작이어도 예고편에 넣지 않고, 비슷한 작품 문구도 보이지 않는다', async (svuTitle, originalTitle) => {
    server.use(
      http.get(`*${endpoints.topContents}`, () =>
        ok({ items: [{ rank: 1, content: { ...contents[0], contentId: 'svu', title: svuTitle, originalTitle, certification: '15' } }] }),
      ),
    );
    const { user } = renderApp('/discover');
    expect(await screen.findByTitle('오만과 편견 예고편')).toBeInTheDocument();
    expect(screen.queryByText(/와 비슷해요/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '다음 예고편' }));
    expect(await screen.findByTitle('화양연화 예고편')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '다음 예고편' }));
    expect(await screen.findByTitle('오만과 편견 예고편')).toBeInTheDocument();
    expect(screen.queryByText(svuTitle)).not.toBeInTheDocument();
  });

  it('발견에서 아티클 더보기로 아티클 모음에 가서 조회순으로 정렬하고 관련 작품 상세 및 찜을 쓸 수 있다', async () => {
    const { user, router } = renderApp('/discover');
    // PD 이슈 #111(12/10): 발견은 영상·에디터 추천까지, 아티클 목록은 아티클 모음 화면으로 나눈다
    expect(await screen.findByRole('heading', { name: '취향의 발견' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: '아티클' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: '아티클 더보기' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/discover/articles'));
    expect(await screen.findByRole('heading', { name: '에디터의 발견', level: 1 })).toBeInTheDocument();
    const articles = await screen.findByRole('region', { name: '아티클' });
    // PD 이슈 #111(12/11): 아티클 상세 시안 6편을 모두 등록한다
    expect(
      within(articles)
        .getAllByRole('link')
        .map((link) => link.querySelector('h3')?.textContent),
    ).toEqual([
      '좋아한다는 말보다 오래 남는 영화들',
      '빗소리가 배경음이 되는 영화들',
      '정상인이 한 명도 없습니다',
      '떡밥을 끝까지 회수하는 미스터리',
      '늘 엇갈리는 타이밍에만 사랑하는 영화들',
      '하루를 소중하게 떠올리게 되는 영화',
    ]);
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

  it('새로 등록한 아티클 상세는 시안 문구와 관련 컨텐츠를 보여 준다', async () => {
    renderApp('/discover/articles/nobody-is-normal');
    expect(await screen.findByRole('heading', { name: '정상인이 한 명도 없습니다', level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /01\. 극한직업 \(2019\)/ })).toBeInTheDocument();
    expect(screen.getByText('범인은 놓쳐도 손님은 놓칠 수 없다.')).toBeInTheDocument();
    const related = screen.getByRole('region', { name: '관련 컨텐츠' });
    expect(within(related).getByText('예능 · 2022')).toBeInTheDocument();
  });

  it('아티클 출처는 TMDB로 연결하고, 관련 컨텐츠는 시안대로 본문과 다를 수 있다 (#111)', async () => {
    renderApp('/discover/articles/films-about-missed-timing');
    expect(await screen.findByRole('heading', { name: '늘 엇갈리는 타이밍에만 사랑하는 영화들', level: 1 })).toBeInTheDocument();
    const sources = screen.getAllByRole('link', { name: 'TMDB' });
    expect(sources.map((link) => link.getAttribute('href'))).toEqual([
      'https://www.themoviedb.org/movie/11104',
      'https://www.themoviedb.org/movie/11220',
      'https://www.themoviedb.org/search?query=Days%20of%20Being%20Wild',
    ]);
    const related = screen.getByRole('region', { name: '관련 컨텐츠' });
    expect(within(related).getByText('해피 투게더')).toBeInTheDocument();
    expect(within(related).getByText('영화 · 1997')).toBeInTheDocument();
    expect(within(related).queryByText('아비정전')).not.toBeInTheDocument();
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
