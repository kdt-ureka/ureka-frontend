import { act, screen, waitFor, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { signIn } from '@/app/api/session';
import { mockState } from '@/mocks/state';
import { asMember, renderApp, setupAppServer } from './app-helpers';

setupAppServer();

it('같은 장르 추천 화면에서 로그인하면 비회원 카드를 비우고 회원 추천으로 시청처를 연다', async () => {
  const path = '/persona/system-rekkang/recommend';
  const { router, user } = renderApp(path);
  async function recommend() {
    await user.click(await screen.findByRole('button', { name: /영화·드라마/ }));
    await user.click(screen.getByRole('button', { name: '로맨스' }));
    await user.click(screen.getByRole('button', { name: '코미디' }));
    await user.click(screen.getByRole('button', { name: '스릴러' }));
    await user.click(screen.getByRole('button', { name: '추천받기' }));
    return (await screen.findAllByRole('article'))[0];
  }
  const guestCard = await recommend();
  expect(Object.values(mockState.recommendationRuns).some(({ owner }) => owner === 'guest')).toBe(true);

  act(() => {
    asMember();
    signIn('mock-access-token');
  });
  expect(router.state.location.pathname).toBe(path);
  expect(guestCard).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: '보러 가기' })).not.toBeInTheDocument();

  const memberCard = await recommend();
  const popup = { opener: null, location: { href: '' }, close: vi.fn() };
  const open = vi.spyOn(window, 'open').mockReturnValue(popup as unknown as Window);
  try {
    await user.click(within(memberCard).getByRole('button', { name: '보러 가기' }));
    await user.click(await screen.findByRole('button', { name: '넷플릭스에서 보기' }));
    await waitFor(() => expect(popup.location.href).toBe('https://example.com/watch/netflix'));
    expect(mockState.ratingClicks['mock-user']['content-1']).toBeDefined();
  } finally {
    open.mockRestore();
  }
});
