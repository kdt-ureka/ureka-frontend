import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, it } from 'vitest';
import type { ContentDetail, SearchHit } from '@/app/api/contract';
import { contents } from '@/mocks/data';
import { renderApp, server, setupAppServer } from './app-helpers';
import { fail, ok } from './http-helpers';

setupAppServer();

const HERO = '오늘 뭘 볼지 고민된다면, 골라드릴게요.';

const lookup = (lookupTitle: string, items: SearchHit[]) =>
  http.get('*/api/content/v1/search', ({ request }) =>
    ok({ items: new URL(request.url).searchParams.get('q') === lookupTitle ? items : [], nextCursor: null }),
  );

describe('홈 화제작 Top 10', () => {
  it('피그마 순서대로 10개와 컬렉션 대표 태그를 표시한다', async () => {
    server.use(lookup('', []));
    renderApp('/');
    const group = await screen.findByRole('group', { name: '화제작 Top 10 작품 목록' });
    const cards = within(group).getAllByRole('listitem');
    expect(cards).toHaveLength(10);
    expect(within(cards[0]).getByRole('heading', { name: '100일의 거짓말' })).toBeInTheDocument();
    expect(within(cards[0]).getByText('1')).toBeInTheDocument();
    expect(cards[0].querySelector('img')).toHaveAttribute('src', '/assets/figma/home/collections/top-ten-1.webp');
    expect(within(cards[9]).getByRole('heading', { name: '대리 수능' })).toBeInTheDocument();
    expect(within(cards[9]).getByText('10')).toBeInTheDocument();
    const section = screen.getByRole('region', { name: '너 그거 봤어? 지금 화제작 Top 10' });
    expect(within(section).getByRole('list', { name: '컬렉션 태그' })).toHaveTextContent('12월 1주 화제작');
  });

  it('추가 컬렉션 세 줄에 태그와 작품 10개씩을 표시한다', async () => {
    server.use(lookup('', []));
    renderApp('/');
    const rows = [
      { title: '겨울감이 느껴지는 작품 TOP 10', tag: '차가운 공기', first: '러브레터', last: '폴라 익스프레스' },
      { title: '첫사랑때문에 울어 본 사람', tag: '그시절연애', first: '퍼스트 러브 하츠코이', last: '사일런트' },
      { title: '전 세계가 열광한 시리즈 TOP 10', tag: '스페인', first: '기묘한 이야기', last: '더 라스트 오브 어스' },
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
    const content = { ...contents[0], title: '굿파트너', posterUrl: 'https://image.test/good-partner.jpg' };
    server.use(
      lookup('굿 파트너', [
        { type: 'CONTENT', id: 'different', title: '나쁜 파트너' },
        { type: 'CONTENT', id: content.contentId, title: content.title },
      ]),
      http.get('*/api/content/v1/contents/:contentId', () => ok({ content })),
    );
    const { user, router } = renderApp('/');
    const link = await screen.findByRole('link', { name: /굿 파트너/ });
    expect(link).toHaveAttribute('href', `/contents/${content.contentId}`);
    expect(link.querySelector('img')).toHaveAttribute('src', content.posterUrl);
    const save = screen.getByRole('button', { name: '굿 파트너 찜' });
    await user.click(save);
    expect(save).toHaveAttribute('aria-pressed', 'true');
    expect(router.state.location.pathname).toBe('/');
    await user.click(save);
    expect(save).toHaveAttribute('aria-pressed', 'false');
    await user.click(link);
    await waitFor(() => expect(router.state.location.pathname).toBe(`/contents/${content.contentId}`));
  });

  it('동명 작품이 둘이면 임의의 상세 링크를 넣지 않는다', async () => {
    server.use(
      lookup('라이어', [
        { type: 'CONTENT', id: 'other-1', title: '라이어' },
        { type: 'CONTENT', id: 'other-2', title: '라이어' },
      ]),
    );
    renderApp('/');
    const heading = await screen.findByRole('heading', { name: '라이어' });
    const card = within(heading.closest('article')!);
    expect(await card.findByText('상세 정보 준비 중')).toBeInTheDocument();
    expect(card.queryByRole('link')).not.toBeInTheDocument();
  });

  it('작품 조회가 실패해도 추천 배너와 지정 순위는 표시한다', async () => {
    server.use(http.get('*/api/content/v1/search', () => fail(500, 'INTERNAL_ERROR')));
    renderApp('/');
    expect(await screen.findByRole('heading', { name: HERO })).toBeInTheDocument();
    const heading = await screen.findByRole('heading', { name: '100일의 거짓말' });
    const card = within(heading.closest('article')!);
    expect(await card.findByText('상세를 확인할 수 없어요')).toBeInTheDocument();
    expect(card.queryByRole('link')).not.toBeInTheDocument();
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
