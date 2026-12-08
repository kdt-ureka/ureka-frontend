import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { contents } from '@/mocks/data';
import { asMember, renderApp, server, setupAppServer } from './app-helpers';

setupAppServer();

describe('숏츠와 평가 화면', () => {
  it('비회원이 숏츠에 직접 들어와 영상 없는 작품을 넘기면 YouTube 기본 플레이어를 표시한다', async () => {
    const [withoutVideo, withVideo] = contents;
    server.use(
      http.get('*/api/content/v1/top-contents', () =>
        HttpResponse.json({ data: { items: [withoutVideo, withVideo].map((content, index) => ({ rank: index + 1, content })) } }),
      ),
      http.get('*/api/content/v1/contents/:contentId', ({ params }) =>
        HttpResponse.json({
          data: {
            content:
              params.contentId === withVideo.contentId
                ? { ...withVideo, video: { site: 'YouTube', key: 'abc123', name: '예고편', type: 'Trailer', url: '' } }
                : withoutVideo,
          },
        }),
      ),
    );
    const { user, router } = renderApp('/shorts');
    expect(await screen.findByText(/이 작품은 여기서 재생할 예고편이 없어요/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '다음 숏츠' }));
    const frame = await screen.findByTitle(`${withVideo.title} 예고편`);
    expect(router.state.location.pathname).toBe('/shorts');
    expect(frame).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/abc123?autoplay=0&rel=0');
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '이전 숏츠' }));
    expect(screen.queryByTitle(`${withVideo.title} 예고편`)).not.toBeInTheDocument();
  });

  it('숏츠의 작품 상세는 현재 작품 ID의 상세로 이동한다', async () => {
    const [, content] = contents;
    server.use(http.get('*/api/content/v1/top-contents', () => HttpResponse.json({ data: { items: [{ rank: 1, content }] } })));
    asMember();
    const { user, router } = renderApp('/shorts');
    await screen.findByRole('heading', { name: content.title });
    await user.click(screen.getByRole('button', { name: '작품 상세' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/contents/${content.contentId}`));
  });

  it('평가 대기에서 별점과 리뷰를 작성하면 완료 목록으로 이동한다', async () => {
    asMember();
    const { user } = renderApp('/evaluation');
    expect(await screen.findByRole('heading', { name: '평가' })).toBeInTheDocument();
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
