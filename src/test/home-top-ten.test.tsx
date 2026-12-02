import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, it } from 'vitest';
import type { ContentDetail, TopContent } from '@/app/api/contract';
import { contents } from '@/mocks/data';
import { renderApp, server, setupAppServer } from './app-helpers';
import { fail, ok } from './http-helpers';

setupAppServer();

const HERO = '오늘 뭐 볼지 고민된다면, 골라드릴게요.';

function topItem(rank: number, overrides: Partial<TopContent['content']> = {}): TopContent {
  return {
    rank,
    content: {
      contentId: `top-${rank}`,
      title: `인기작 ${rank}`,
      originalTitle: null,
      releaseYear: 2019,
      contentTypeId: 'type-movie-drama',
      genreIds: [],
      runtimeMinutes: 120,
      description: null,
      posterUrl: null,
      certification: null,
      ...overrides,
    },
  };
}

const useTop = (items: TopContent[]) => server.use(http.get('*/api/content/v1/top-contents', () => ok({ items })));

describe('HOME-002 · 홈 인기 Top 10', () => {
  it('서버가 준 순서대로 순위, 제목, 유형과 연도를 보여 준다', async () => {
    useTop([
      topItem(1, { title: '기생충', posterUrl: 'https://image.test/parasite.jpg' }),
      topItem(2, { title: '살인의 추억', releaseYear: 2003 }),
    ]);
    renderApp('/');
    const section = await screen.findByRole('group', { name: '인기 작품 Top 10' });
    const cards = within(section).getAllByRole('listitem');
    expect(cards).toHaveLength(2);
    expect(within(cards[0]).getByText('1')).toBeInTheDocument();
    expect(within(cards[0]).getByRole('heading', { name: '기생충' })).toBeInTheDocument();
    expect(await within(cards[0]).findByText('영화·드라마 · 2019')).toBeInTheDocument();
    expect(cards[0].querySelector('img')).toHaveAttribute('src', 'https://image.test/parasite.jpg');
    expect(within(cards[1]).getByRole('heading', { name: '살인의 추억' })).toBeInTheDocument();
    expect(await within(cards[1]).findByText('영화·드라마 · 2003')).toBeInTheDocument();
  });

  it('카드를 누르면 그 작품의 상세로 간다', async () => {
    useTop([topItem(1, { contentId: 'content-1', title: '동네 한 바퀴 식당' })]);
    const { user, router } = renderApp('/');
    await user.click(await screen.findByRole('link', { name: /동네 한 바퀴 식당/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/contents/content-1'));
  });

  it('포스터와 연도가 없어도 카드는 나온다', async () => {
    useTop([topItem(1, { posterUrl: null, releaseYear: null })]);
    renderApp('/');
    const section = await screen.findByRole('group', { name: '인기 작품 Top 10' });
    expect(within(section).getByRole('heading', { name: '인기작 1' })).toBeInTheDocument();
    expect(section.querySelector('img')).toBeNull();
    expect(await within(section).findByText('영화·드라마')).toBeInTheDocument();
  });

  it('5편이 넘으면 다음 버튼으로 넘기고, 5편 이하면 넘길 수 없다', async () => {
    useTop(Array.from({ length: 10 }, (_, index) => topItem(index + 1)));
    const { user } = renderApp('/');
    const next = await screen.findByRole('button', { name: 'Top 10 다음 작품' });
    expect(screen.getByRole('button', { name: 'Top 10 이전 작품' })).toBeDisabled();
    await user.click(next);
    expect(next).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Top 10 이전 작품' })).toBeEnabled();
  });

  it('작품이 0편이면 구역을 숨긴다', async () => {
    useTop([]);
    renderApp('/');
    expect(await screen.findByRole('heading', { name: HERO })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Top 10' })).not.toBeInTheDocument());
  });

  it('조회에 실패하면 구역만 숨기고 홈은 그대로 쓴다', async () => {
    server.use(http.get('*/api/content/v1/top-contents', () => fail(500, 'INTERNAL_ERROR')));
    renderApp('/');
    expect(await screen.findByRole('heading', { name: HERO })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '추천받기' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Top 10' })).not.toBeInTheDocument());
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
