import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { asMember, renderApp, setupAppServer } from './app-helpers';

setupAppServer();

describe('숏츠와 평가 화면', () => {
  it('숏츠는 방향 버튼으로 확인된 프레임 사이를 이동한다', async () => {
    asMember();
    const { user } = renderApp('/shorts');
    expect(await screen.findByRole('heading', { name: '동네 한 바퀴 식당' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '다음 숏츠' }));
    expect(screen.getByRole('button', { name: '이전 숏츠' })).toBeInTheDocument();
  });

  it('숏츠의 작품 상세는 같은 제목의 작품 상세로 이동한다', async () => {
    asMember();
    const { user, router } = renderApp('/shorts');
    await screen.findByRole('heading', { name: '동네 한 바퀴 식당' });
    await user.click(screen.getByRole('button', { name: '작품 상세' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/contents/content-1'));
  });

  it('평가 대기 카드는 접힌 상태로 시작하고, 펼쳐 평가를 작성하면 완료 목록으로 이동한다', async () => {
    asMember();
    const { user } = renderApp('/evaluation');
    expect(await screen.findByRole('heading', { name: '평가' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /평가 대기/ })).toHaveAttribute('aria-selected', 'true');
    const panel = within(screen.getByRole('tabpanel'));
    expect(panel.getAllByRole('button', { expanded: false, name: /평가 펼치기/ })).toHaveLength(panel.getAllByRole('article').length);
    expect(panel.queryByRole('textbox', { name: '리뷰' })).not.toBeInTheDocument();
    await user.click(panel.getByRole('button', { name: '데드라인 평가 펼치기' }));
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
    asMember();
    const { user } = renderApp('/evaluation');
    await screen.findByRole('heading', { name: '평가' });
    await user.click(screen.getByRole('tab', { name: /평가 완료/ }));
    await user.click(screen.getByRole('button', { name: '데드라인 평가 수정' }));
    await user.click(screen.getByRole('button', { name: '취소' }));
    const card = () => screen.getByRole('button', { name: '데드라인 평가 수정' }).closest('article') as HTMLElement;
    expect(within(card()).getByRole('img', { name: '별점 4.0점' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '데드라인 평가 수정' }));
    await user.click(screen.getByRole('radio', { name: '2점' }));
    const review = screen.getByRole('textbox', { name: '리뷰' });
    await user.clear(review);
    await user.type(review, '다시 보니 평범했어요');
    await user.click(screen.getByRole('button', { name: '저장' }));
    expect(await screen.findByText('“다시 보니 평범했어요”')).toBeInTheDocument();
    expect(within(card()).getByRole('img', { name: '별점 2.0점' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '저장' })).not.toBeInTheDocument();
  });

  it('평가 요청을 지우면 되돌리기로 다시 살린다', async () => {
    asMember();
    const { user } = renderApp('/evaluation');
    await screen.findByRole('heading', { name: '평가' });
    await user.click(screen.getByRole('button', { name: '출근은 내일 평가 요청 닫기' }));
    expect(screen.getByRole('tab', { name: '평가 대기 3' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('‘출근은 내일’ 평가 요청을 지웠어요');
    await user.click(screen.getByRole('button', { name: '되돌리기' }));
    expect(screen.getByRole('tab', { name: '평가 대기 4' })).toBeInTheDocument();
  });
});
