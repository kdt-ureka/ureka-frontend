import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { asMember, renderApp, setupAppServer } from './app-helpers';

setupAppServer();

describe('숏츠와 평가 화면', () => {
  it('비회원도 숏츠 주소에서 발견으로 이동하고 예고편을 넘길 수 있다', async () => {
    const { user, router } = renderApp('/shorts');
    expect(await screen.findByRole('heading', { name: '취향의 발견' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/discover');
    // PD 리뷰(#112): 재생 버튼 없이 바로 영상(소리 없이 자동 재생)
    expect(screen.queryByRole('button', { name: '오만과 편견 예고편 재생' })).not.toBeInTheDocument();
    expect(screen.getByTitle('오만과 편견 예고편')).toHaveAttribute(
      'src',
      expect.stringMatching(/youtube-nocookie\.com\/embed\/Ur_DIHs92NM\?autoplay=1&mute=1/),
    );
    await user.click(screen.getByRole('button', { name: '다음 예고편' }));
    expect(screen.queryByTitle('오만과 편견 예고편')).not.toBeInTheDocument();
    expect(screen.getByTitle('화양연화 예고편')).toHaveAttribute('src', expect.stringContaining('embed/WJj9-t2A-_o'));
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
    expect(within(articles).getAllByRole('link').map((link) => link.querySelector('h3')?.textContent)).toEqual([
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
