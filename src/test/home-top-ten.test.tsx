import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import type { ContentDetail, SearchHit } from '@/app/api/contract';
import { homeCollections } from '@/features/home/collections';
import { contents } from '@/mocks/data';
import { renderApp, server, setupAppServer } from './app-helpers';
import { fail, ok } from './http-helpers';

setupAppServer();

const HERO = '오늘 뭘 볼지 고민된다면, 골라드릴게요.';

const lookup = (lookupTitle: string, items: SearchHit[]) =>
  http.get('*/api/content/v1/search', ({ request }) =>
    ok({ items: new URL(request.url).searchParams.get('q') === lookupTitle ? items : [], nextCursor: null }),
  );

function mockTopTen(certifications: Record<string, string | null> = {}) {
  const works = homeCollections[0].titles.map((title, index) => ({
    ...contents[0],
    contentId: `top-ten-${index}`,
    title,
    posterUrl: null,
    releaseYear: homeCollections[0].releaseYears?.[title] ?? contents[0].releaseYear,
    certification: title in certifications ? certifications[title] : '12',
  }));
  server.use(
    http.get('*/api/content/v1/search', ({ request }) => {
      const work = works.find(({ title }) => title === new URL(request.url).searchParams.get('q'));
      const items: SearchHit[] = work ? [{ type: 'CONTENT', id: work.contentId, title: work.title }] : [];
      return ok({ items, nextCursor: null });
    }),
    http.get('*/api/content/v1/contents/:contentId', ({ params }) =>
      ok({ content: works.find((work) => work.contentId === params.contentId) }),
    ),
  );
}

describe('홈 화제작 Top 10', () => {
  it('12월 화제작 10개의 순서, 포스터, 상세 링크, 12월 태그를 표시한다', async () => {
    mockTopTen();
    renderApp('/');
    const group = await screen.findByRole('group', { name: '화제작 Top 10 작품 목록' });
    await waitFor(() => expect(within(group).getAllByRole('listitem')).toHaveLength(10));
    const cards = within(group).getAllByRole('listitem');
    expect(cards.map((card) => within(card).getByRole('heading').textContent)).toEqual([
      '100일의 거짓말',
      '폭군의 셰프',
      '라이어',
      '사랑이 온다',
      '굿파트너',
      '서울 자가에 대기업 다니는 김 부장 이야기',
      '중증외상센터',
      '가족관계증명서',
      '선재 업고 튀어',
      '미스터리 수사단',
    ]);
    expect(within(cards[0]).getByText('1')).toBeInTheDocument();
    // 원래 작품의 예비 그림만 쓰고, DB 작품으로 바꾼 칸에는 다른 작품 그림을 대신 쓰지 않는다
    const slots = [1, null, 3, 4, 5, null, null, 9, null, null];
    slots.forEach((slot, index) =>
      slot
        ? expect(cards[index].querySelector('img')).toHaveAttribute('src', `/assets/figma/home/collections/top-ten-${slot}.webp`)
        : expect(cards[index].querySelector('img')).toBeNull(),
    );
    expect(within(cards[2]).getByRole('link')).toHaveAttribute('href', '/contents/top-ten-2');
    expect(within(cards[9]).getByText('10')).toBeInTheDocument();
    const section = screen.getByRole('region', { name: '너 그거 봤어? 지금 화제작 Top 10' });
    const tags = within(within(section).getByRole('list', { name: '컬렉션 태그' }));
    expect(tags.getByText('# 12월 화제작')).toBeInTheDocument();
  });

  it('홈 Top 10은 가로 Carousel의 처음과 마지막 화살표 상태를 유지한다', async () => {
    mockTopTen();
    const { user } = renderApp('/');
    const carousel = await screen.findByRole('group', { name: '화제작 Top 10 작품 목록' });
    const previous = within(carousel).getByRole('button', { name: 'Top 10 이전 작품' });
    const next = within(carousel).getByRole('button', { name: 'Top 10 다음 작품' });
    const track = within(carousel).getByRole('list');
    const viewport = track.parentElement!;
    const scrollBy = vi.fn();
    Object.defineProperties(viewport, {
      clientWidth: { value: 1048 },
      scrollWidth: { value: 2108 },
      scrollBy: { value: scrollBy },
    });
    const items = await within(track).findAllByRole('listitem');
    vi.spyOn(items[0], 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 336));
    vi.spyOn(items[1], 'getBoundingClientRect').mockReturnValue(new DOMRect(212, 0, 200, 336));
    fireEvent.scroll(viewport);
    expect(previous).toBeDisabled();
    expect(next).not.toBeDisabled();

    await user.click(next);
    expect(scrollBy).toHaveBeenCalledWith({ left: 1060, behavior: 'smooth' });
    viewport.scrollLeft = 1060;
    fireEvent.scroll(viewport);
    expect(previous).not.toBeDisabled();
    expect(next).toBeDisabled();
  });

  it('추가 컬렉션 세 줄에 태그와 작품 10개씩을 표시한다', async () => {
    server.use(lookup('', []));
    renderApp('/');
    const rows = [
      { title: '겨울감이 느껴지는 작품 TOP 10', tag: '차가운 공기', first: '러브레터', last: '나 홀로 집에' },
      { title: '첫사랑때문에 울어 본 사람', tag: '그시절연애', first: '퍼스트 러브 하츠코이', last: '사일런트' },
      { title: '전 세계가 열광한 시리즈 TOP 10', tag: '스페인', first: '기묘한 이야기', last: '로키' },
    ];
    for (const { title, tag, first, last } of rows) {
      const section = within(await screen.findByRole('region', { name: title }));
      expect(section.getByRole('list', { name: '컬렉션 태그' })).toHaveTextContent(tag);
      const cards = within(section.getByRole('group')).getAllByRole('article');
      expect(cards).toHaveLength(10);
      expect(within(cards[0]).getByRole('heading', { name: first })).toBeInTheDocument();
      expect(within(cards[9]).getByRole('heading', { name: last })).toBeInTheDocument();
    }
  });

  it('작품명이 일치하는 상세만 연결하고 찜을 눌러도 상세로 이동하지 않는다', async () => {
    const content = { ...contents[0], title: '중증외상센터', posterUrl: 'https://image.test/blue-road.jpg' };
    server.use(
      lookup('중증외상센터', [
        { type: 'CONTENT', id: 'different', title: '나쁜 파트너' },
        { type: 'CONTENT', id: content.contentId, title: content.title },
      ]),
      http.get('*/api/content/v1/contents/:contentId', () => ok({ content })),
    );
    const { user, router } = renderApp('/');
    const link = await screen.findByRole('link', { name: /중증외상센터/ });
    expect(link).toHaveAttribute('href', `/contents/${content.contentId}`);
    expect(link.querySelector('img')).toHaveAttribute('src', content.posterUrl);
    const save = screen.getByRole('button', { name: '중증외상센터 찜' });
    await user.click(save);
    expect(save).toHaveAttribute('aria-pressed', 'true');
    expect(router.state.location.pathname).toBe('/');
    await user.click(save);
    expect(save).toHaveAttribute('aria-pressed', 'false');
    await user.click(link);
    await waitFor(() => expect(router.state.location.pathname).toBe(`/contents/${content.contentId}`));
  });

  it('청소년 관람불가로 확인된 작품만 빼고 등급 미확인 작품은 순서대로 표시한다', async () => {
    mockTopTen({
      '100일의 거짓말': '19',
      '폭군의 셰프': '청소년 관람불가',
      라이어: null,
      '서울 자가에 대기업 다니는 김 부장 이야기': '18',
    });
    renderApp('/');
    const group = within(await screen.findByRole('group', { name: '화제작 Top 10 작품 목록' }));
    await waitFor(() => expect(group.getAllByRole('listitem')).toHaveLength(7));
    const cards = group.getAllByRole('listitem');
    expect(cards.map((card) => within(card).getByRole('heading').textContent)).toEqual([
      '라이어',
      '사랑이 온다',
      '굿파트너',
      '중증외상센터',
      '가족관계증명서',
      '선재 업고 튀어',
      '미스터리 수사단',
    ]);
    expect(within(cards[0]).getByText('1')).toBeInTheDocument();
    expect(cards[0].querySelector('img')).toHaveAttribute('src', '/assets/figma/home/collections/top-ten-3.webp');
  });

  it('동명 작품이 둘이면 상세 연결 없이 제목만 표시한다', async () => {
    server.use(
      lookup('미스터리 수사단', [
        { type: 'CONTENT', id: 'other-1', title: '미스터리 수사단' },
        { type: 'CONTENT', id: 'other-2', title: '미스터리 수사단' },
      ]),
    );
    renderApp('/');
    const group = within(await screen.findByRole('group', { name: '화제작 Top 10 작품 목록' }));
    const card = (await group.findByRole('heading', { name: '미스터리 수사단' })).closest('li')!;
    await waitFor(() => expect(within(card).queryByText('작품 확인 중')).not.toBeInTheDocument());
    expect(within(card).queryByRole('link')).not.toBeInTheDocument();
  });

  it('같은 제목이 여럿이면 PD가 정한 공개 연도의 작품만 연결한다', async () => {
    const liar = (contentId: string, releaseYear: number) => ({ ...contents[0], contentId, title: '라이어', releaseYear });
    const works = [liar('liar-2019', 2019), liar('liar-2026', 2026)];
    server.use(
      lookup(
        '라이어',
        works.map(({ contentId, title }) => ({ type: 'CONTENT' as const, id: contentId, title })),
      ),
      http.get('*/api/content/v1/contents/:contentId', ({ params }) =>
        ok({ content: works.find((work) => work.contentId === params.contentId) }),
      ),
    );
    renderApp('/');
    const group = within(await screen.findByRole('group', { name: '화제작 Top 10 작품 목록' }));
    expect(await group.findByRole('link', { name: (name) => name.endsWith('라이어') })).toHaveAttribute('href', '/contents/liar-2026');
  });

  it('작품 조회가 실패해도 홈 추천 배너와 화제작 10개는 표시한다', async () => {
    server.use(http.get('*/api/content/v1/search', () => fail(500, 'INTERNAL_ERROR')));
    renderApp('/');
    expect(await screen.findByRole('heading', { name: HERO })).toBeInTheDocument();
    const group = within(screen.getByRole('group', { name: '화제작 Top 10 작품 목록' }));
    expect(group.getAllByRole('listitem')).toHaveLength(10);
    expect(await group.findAllByText('상세를 확인할 수 없어요')).toHaveLength(10);
    expect(group.queryByRole('link')).not.toBeInTheDocument();
  });
});

describe('CONTENT-001 · 작품 상세 상단 그림', () => {
  const base = contents[0];
  const useDetail = (overrides: Partial<ContentDetail>) => {
    server.use(http.get('*/api/content/v1/contents/:contentId', () => ok({ content: { ...base, ...overrides } })));
  };
  const still = async () => screen.findByRole('img', { name: `${base.title} 미리보기` });

  it('배경 그림이 있으면 그 그림을 쓴다', async () => {
    useDetail({ backdropUrl: 'https://image.test/backdrop.jpg', posterUrl: 'https://image.test/poster.jpg' });
    renderApp(`/contents/${base.contentId}`);
    expect(await still()).toHaveAttribute('src', 'https://image.test/backdrop.jpg');
  });

  it('배경 그림이 없으면 포스터를 쓴다', async () => {
    useDetail({ backdropUrl: null, posterUrl: 'https://image.test/poster.jpg' });
    renderApp(`/contents/${base.contentId}`);
    expect(await still()).toHaveAttribute('src', 'https://image.test/poster.jpg');
  });

  it('둘 다 없으면 다른 작품 그림 대신 빈 그림 칸을 보여 준다', async () => {
    useDetail({ backdropUrl: null, posterUrl: null });
    renderApp(`/contents/${base.contentId}`);
    expect(await screen.findByRole('img', { name: `${base.title} 그림 없음` })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: `${base.title} 미리보기` })).toBeNull();
    expect(document.querySelector('img[src="/assets/figma/content/still.webp"]')).toBeNull();
  });

  it('그림이 없어도 영상이 있으면 재생 버튼은 보여 준다', async () => {
    useDetail({
      backdropUrl: null,
      posterUrl: null,
      video: { site: 'YouTube', key: 'abc123', name: '예고편', type: 'Trailer', url: 'https://www.youtube.com/watch?v=abc123' },
    });
    renderApp(`/contents/${base.contentId}`);
    expect(await screen.findByRole('button', { name: '예고편 재생' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: `${base.title} 미리보기` })).toBeNull();
  });

  it('서버가 배경 칸을 아직 주지 않아도 포스터로 나온다', async () => {
    useDetail({ backdropUrl: undefined, posterUrl: 'https://image.test/poster.jpg' });
    renderApp(`/contents/${base.contentId}`);
    expect(await still()).toHaveAttribute('src', 'https://image.test/poster.jpg');
  });

  it('배경 그림을 못 불러오면 포스터로 바꾼다', async () => {
    useDetail({ backdropUrl: 'https://image.test/backdrop.jpg', posterUrl: 'https://image.test/poster.jpg' });
    renderApp(`/contents/${base.contentId}`);
    fireEvent.error(await still());
    expect(await still()).toHaveAttribute('src', 'https://image.test/poster.jpg');
  });

  it('배경 그림과 포스터를 모두 못 불러오면 빈 그림 칸으로 바꾼다', async () => {
    useDetail({ backdropUrl: 'https://image.test/backdrop.jpg', posterUrl: 'https://image.test/poster.jpg' });
    renderApp(`/contents/${base.contentId}`);
    fireEvent.error(await still());
    fireEvent.error(await still());
    expect(screen.queryByRole('img', { name: `${base.title} 미리보기` })).toBeNull();
    expect(screen.getByRole('img', { name: `${base.title} 그림 없음` })).toBeInTheDocument();
  });
});
