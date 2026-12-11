import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, it } from 'vitest';
import type { ContentDetail, ContentSummary } from '@/app/api/contract';
import { contents } from '@/mocks/data';
import { renderApp, server, setupAppServer } from './app-helpers';
import { fail, ok } from './http-helpers';

setupAppServer();

const base = contents[0];
const path = `/contents/${base.contentId}`;
const useDetail = (overrides: Partial<ContentDetail>) =>
  server.use(http.get('*/api/content/v1/contents/:contentId', () => ok({ content: { ...base, ...overrides } })));
const video = { site: 'YouTube', key: 'abc123', name: '메인 예고편', type: 'Trailer', url: 'https://www.youtube.com/watch?v=abc123' };
const loaded = () => screen.findByRole('heading', { level: 1, name: base.title });

describe('CONTENT-003 · 작품 상세의 대표 영상', () => {
  it('YouTube 영상이 있으면 재생 버튼을 누를 때 화면 안에서 재생한다', async () => {
    useDetail({ video });
    const { user } = renderApp(path);
    await user.click(await screen.findByRole('button', { name: '예고편 재생' }));
    const frame = screen.getByTitle(`${base.title} 예고편`);
    expect(frame).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/abc123?autoplay=1&rel=0');
    expect(screen.queryByRole('img', { name: `${base.title} 미리보기` })).toBeNull();
  });

  it('영상이 없으면 재생 버튼이 없다', async () => {
    useDetail({ video: null });
    renderApp(path);
    await loaded();
    expect(screen.queryByRole('button', { name: /재생/ })).toBeNull();
    expect(screen.queryByRole('link', { name: /새 창/ })).toBeNull();
  });

  it('서버가 영상 칸을 아직 주지 않아도 재생 버튼 없이 나온다', async () => {
    useDetail({ video: undefined });
    renderApp(path);
    await loaded();
    expect(screen.queryByRole('button', { name: /재생/ })).toBeNull();
  });

  it('YouTube가 아닌 영상은 새 창 링크로 연다', async () => {
    useDetail({ video: { ...video, site: 'Vimeo', type: 'Teaser', url: 'https://vimeo.com/1' } });
    renderApp(path);
    const link = await screen.findByRole('link', { name: '티저 보기 (새 창)' });
    expect(link).toHaveAttribute('href', 'https://vimeo.com/1');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it.each([
    ['javascript: 주소', 'javascript:alert(1)'],
    ['data: 주소', 'data:text/html,<script>alert(1)</script>'],
    ['허용하지 않은 도메인', 'https://evil.example.com/v/1'],
    ['허용한 이름을 흉내 낸 도메인', 'https://vimeo.com.evil.example.com/1'],
    ['https가 아닌 주소', 'http://vimeo.com/1'],
    ['주소가 아닌 값', 'not a url'],
  ])('YouTube가 아닌 영상의 주소가 %s면 재생 버튼과 링크를 만들지 않는다', async (_name, url) => {
    useDetail({ video: { ...video, site: 'Other', url } });
    renderApp(path);
    await loaded();
    expect(screen.queryByRole('link', { name: /보기 \(새 창\)/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /재생/ })).toBeNull();
    expect(document.querySelector(`a[href="${url}"]`)).toBeNull();
  });

  it('YouTube 영상은 주소가 이상해도 영상 키만 써서 재생한다', async () => {
    useDetail({ video: { ...video, url: 'javascript:alert(1)' } });
    const { user } = renderApp(path);
    await user.click(await screen.findByRole('button', { name: '예고편 재생' }));
    const frame = document.querySelector('iframe');
    expect(frame).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/abc123?autoplay=1&rel=0');
  });
});

describe('CONTENT-001 · 작품 상세의 수집 정보', () => {
  it('작품 정보에서 출연진을 요약하고 더보기에서 배역과 사진을 표시한다', async () => {
    useDetail({
      cast: [
        { personId: 'p1', name: '송강호', characterName: '기택', profileUrl: 'https://image.test/song.jpg', isMajorCast: true },
        { personId: 'p2', name: '이선균', characterName: null, profileUrl: null, isMajorCast: true },
      ],
    });
    const { user } = renderApp(path);
    await user.click(await screen.findByRole('button', { name: '더보기' }));
    const section = await screen.findByRole('list', { name: '출연진' });
    const items = within(section).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(within(items[0]).getByText('송강호')).toBeInTheDocument();
    expect(within(items[0]).getByText('기택 역')).toBeInTheDocument();
    expect(items[0].querySelector('img')).toHaveAttribute('src', 'https://image.test/song.jpg');
    expect(within(items[1]).getByText('이선균')).toBeInTheDocument();
    expect(within(items[1]).queryByText(/역$/)).toBeNull();
    expect(items[1].querySelector('img')).toBeNull();
  });

  it('출연진 사진을 못 불러오면 이름 첫 글자로 바꾼다', async () => {
    useDetail({ cast: [{ personId: 'p1', name: '송강호', profileUrl: 'https://image.test/broken.jpg' }] });
    const { user } = renderApp(path);
    await user.click(await screen.findByRole('button', { name: '더보기' }));
    const section = await screen.findByRole('list', { name: '출연진' });
    fireEvent.error(section.querySelector('img')!);
    expect(section.querySelector('img')).toBeNull();
    expect(within(section).getByText('송')).toBeInTheDocument();
  });

  it('출연진이 없으면 출연진 구역이 없다', async () => {
    useDetail({ cast: [] });
    renderApp(path);
    await loaded();
    expect(screen.queryByText('출연', { selector: 'dt' })).toBeNull();
  });

  it('서버가 준 장르 이름을 화면 선택지보다 먼저 쓴다', async () => {
    useDetail({ genreNames: ['드라마', '스릴러', '범죄', '미스터리'] });
    renderApp(path);
    expect(await screen.findByText('드라마, 스릴러, 범죄, 미스터리')).toBeInTheDocument();
  });

  it('한 줄 소개, 시즌 구성, 제작자, 이럴 때 좋아요를 보여 주고 시안에 없는 제작 국가·평점 줄은 없다', async () => {
    useDetail({
      tagline: '행복은 나눌수록 커지잖아요',
      countryCodes: ['KR', 'US'],
      voteAverage: 8.512,
      voteCount: 1200,
      numberOfSeasons: 2,
      numberOfEpisodes: 16,
      creators: [{ personId: 'p9', name: '황동혁' }],
      situations: ['밥 먹으면서', '가볍게', '잔잔한', '네 번째'],
    });
    renderApp(path);
    expect(await screen.findByText('행복은 나눌수록 커지잖아요')).toBeInTheDocument();
    expect(screen.getByText('시즌 2개 · 16부작')).toBeInTheDocument();
    expect(screen.getByText('황동혁')).toBeInTheDocument();
    expect(screen.getByText('밥 먹으면서 · 가볍게 · 잔잔한')).toBeInTheDocument();
    for (const label of ['제작 국가', '평점', '시청 플랫폼', '러닝타임']) expect(screen.queryByText(label, { selector: 'dt' })).toBeNull();
  });

  it('수집된 값이 없으면 그 줄을 보여 주지 않는다', async () => {
    useDetail({ tagline: null, countryCodes: [], voteAverage: null, voteCount: null, numberOfSeasons: null, creators: [], situations: [] });
    renderApp(path);
    await loaded();
    for (const label of ['구성', '제작', '이럴 때 좋아요']) expect(screen.queryByText(label, { selector: 'dt' })).toBeNull();
  });
});

describe('CONTENT-006 · 비슷한 작품', () => {
  const summary = (id: string, title: string): ContentSummary => ({
    contentId: id,
    title,
    originalTitle: null,
    releaseYear: 2003,
    contentTypeId: base.contentTypeId,
    genreIds: [],
    runtimeMinutes: 131,
    description: null,
    posterUrl: null,
    certification: null,
  });
  const useSimilar = (items: ContentSummary[]) => server.use(http.get('*/api/content/v1/contents/:contentId/similar', () => ok({ items })));

  it('서버가 준 작품을 보여 주고, 누르면 그 작품의 상세로 간다', async () => {
    useSimilar([summary(contents[1].contentId, '살인의 추억')]);
    const { user, router } = renderApp(path);
    expect(await screen.findByRole('heading', { name: '비슷한 콘텐츠 추천' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /살인의 추억/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/contents/${contents[1].contentId}`));
  });

  it('비슷한 작품이 없으면 구역을 숨긴다', async () => {
    useSimilar([]);
    renderApp(path);
    await loaded();
    expect(screen.queryByRole('heading', { name: '비슷한 콘텐츠 추천' })).toBeNull();
  });

  it('조회에 실패하면 구역만 숨기고 상세는 그대로 쓴다', async () => {
    server.use(http.get('*/api/content/v1/contents/:contentId/similar', () => fail(500, 'COMMON_INTERNAL_ERROR')));
    renderApp(path);
    await loaded();
    expect(screen.queryByRole('heading', { name: '비슷한 콘텐츠 추천' })).toBeNull();
    expect(screen.getByRole('heading', { name: '작품 정보' })).toBeInTheDocument();
  });
});
