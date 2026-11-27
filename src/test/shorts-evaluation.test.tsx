import { act, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { rate, recordWatch, type ActivityWork } from '@/app/activity';
import { asMember, renderApp, setupAppServer } from './app-helpers';

setupAppServer();

const work = (contentId: string, title: string, releaseYear = 2020): ActivityWork => ({ contentId, title, posterUrl: null, releaseYear });

/** 보러 가기를 누른 순서대로 기록한다. 마지막에 누른 작품이 가장 위에 온다 */
function watch(...works: ActivityWork[]) {
  act(() => works.forEach((item) => recordWatch(item)));
}

describe('숏츠와 평가 화면', () => {
  it('SHORT-001: 예고편이 없으면 고정 화면을 보여 주고 방향 버튼으로 이동한다', async () => {
    asMember();
    const { user } = renderApp('/shorts');
    expect(await screen.findByRole('heading', { name: '출근은 내일' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '다음 숏츠' }));
    expect(screen.getByRole('button', { name: '이전 숏츠' })).toBeInTheDocument();
  });

  it('EVAL-001: 보러 가기를 누른 작품이 없으면 평가 대기가 비어 있다', async () => {
    asMember();
    renderApp('/evaluation');
    expect(await screen.findByRole('heading', { name: '평가' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '평가 대기 0' })).toBeInTheDocument();
    expect(screen.getByText(/보러 가기를 누른 작품이 여기에 모여요/)).toBeInTheDocument();
  });

  it('EVAL-001: 평가 대기에서 별점과 리뷰를 작성하면 완료 목록으로 이동한다', async () => {
    asMember();
    watch(work('c-1', '출근은 내일'));
    const { user } = renderApp('/evaluation');
    expect(await screen.findByRole('heading', { name: '평가' })).toBeInTheDocument();
    expect(screen.getByText('오늘 본 ‘출근은 내일’ 어땠어요?')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: '4점' }));
    await user.type(screen.getByRole('textbox', { name: '리뷰' }), '좋았어요');
    await user.click(screen.getByRole('button', { name: '게시하기' }));
    expect(await screen.findByRole('tab', { name: /평가 완료/ })).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByText('“좋았어요”')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '평가 대기 0' })).toBeInTheDocument();
  });

  it('EVAL-002: 평가 완료 목록의 정렬 메뉴를 연다', async () => {
    asMember();
    act(() => rate(work('c-2', '데드라인'), 4, '퇴근길에 보기 좋았어요.'));
    const { user } = renderApp('/evaluation');
    await screen.findByRole('heading', { name: '평가' });
    await user.click(screen.getByRole('tab', { name: /평가 완료/ }));
    await user.click(screen.getByRole('button', { name: '작성순' }));
    expect(screen.getByRole('menu')).toHaveTextContent('내 별점 높은순');
  });

  it('EVAL-002: 평가 완료 카드를 수정하면 별점과 리뷰를 바꾸고 취소하면 그대로 둔다', async () => {
    asMember();
    act(() => rate(work('c-2', '데드라인'), 4, '퇴근길에 보기 좋았어요.'));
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

  it('EVAL-001: 평가 요청을 지우면 되돌리기로 다시 살린다', async () => {
    asMember();
    watch(work('c-1', '출근은 내일'), work('c-3', '오징어 게임'));
    const { user } = renderApp('/evaluation');
    await screen.findByRole('heading', { name: '평가' });
    expect(screen.getByRole('tab', { name: '평가 대기 2' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '출근은 내일 평가 요청 닫기' }));
    expect(screen.getByRole('tab', { name: '평가 대기 1' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('‘출근은 내일’ 평가 요청을 지웠어요');
    await user.click(screen.getByRole('button', { name: '되돌리기' }));
    expect(screen.getByRole('tab', { name: '평가 대기 2' })).toBeInTheDocument();
  });
});
