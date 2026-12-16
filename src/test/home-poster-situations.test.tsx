import { screen, within } from '@testing-library/react';
import { http } from 'msw';
import { expect, it } from 'vitest';
import { endpoints } from '@/app/api/contract';
import { homeCollections } from '@/features/home/collections';
import { contents } from '@/mocks/data';
import { renderApp, server, setupAppServer } from './app-helpers';
import { ok } from './http-helpers';

setupAppServer();

it('홈 컬렉션마다 해당 작품의 첫 보기 좋은 상황을 포스터에 표시한다', async () => {
  const works = homeCollections.map(({ titles }, index) => ({
    ...contents[0],
    contentId: `collection-first-${index}`,
    title: titles[0],
    situations: ['', `작품 ${index + 1}의 보기 좋은 상황`, '두 번째 후보 문장'],
  }));
  const withoutSituation = { ...contents[0], contentId: 'no-situation', title: '20세기 소녀', situations: [] };
  const fixtures = [...works, withoutSituation];
  server.use(
    http.get(`*${endpoints.search}`, ({ request }) => {
      const match = fixtures.find(({ title }) => title === new URL(request.url).searchParams.get('q'));
      return ok({ items: match ? [{ type: 'CONTENT', id: match.contentId, title: match.title }] : [], nextCursor: null });
    }),
    ...fixtures.map((content) => http.get(`*${endpoints.content(content.contentId)}`, () => ok({ content }))),
  );

  const { user } = renderApp('/');
  for (const [index, work] of works.entries()) {
    const link = await screen.findByRole('link', { name: (name) => name.endsWith(work.title) });
    const poster = within(link).getByText(work.title).previousElementSibling!;
    const tooltip = screen.getByText(`작품 ${index + 1}의 보기 좋은 상황 보기 좋아요`).closest('[role="tooltip"]');
    await user.hover(poster);
    expect(tooltip).toHaveAttribute('data-visible');
    await user.unhover(poster);
    expect(tooltip).not.toHaveAttribute('data-visible');
  }
  expect(screen.queryByText(/두 번째 후보 문장/)).not.toBeInTheDocument();

  const emptyLink = await screen.findByRole('link', { name: (name) => name.endsWith(withoutSituation.title) });
  await user.hover(within(emptyLink).getByText(withoutSituation.title).previousElementSibling!);
  expect(document.querySelector('[role="tooltip"][data-visible]')).toBeNull();
});

it('작품 상세를 받지 못해도 기존 하츠코이 말풍선을 표시한다', async () => {
  server.use(http.get(`*${endpoints.search}`, () => ok({ items: [], nextCursor: null })));
  const { user } = renderApp('/');
  const title = await screen.findByRole('heading', { name: '퍼스트 러브 하츠코이' });
  const tooltip = screen.getByText('첫사랑의 기억을 떠올리고 싶을 때 보기 좋아요').closest('[role="tooltip"]');
  await user.hover(title.previousElementSibling!);
  expect(tooltip).toHaveAttribute('data-visible');
});
