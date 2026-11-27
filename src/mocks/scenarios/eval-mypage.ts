import { activityStore, clearActivity, type ActivityWork } from '@/app/activity';
import { contents, seedUser } from '@/mocks/data';
import { mockState } from '@/mocks/state';

/**
 * 평가·마이페이지 스토리용 가짜 데이터. PageStory가 열 때마다 mockState를 초기화한 뒤 부르므로 다른 스토리로 새지 않는다.
 * Figma MYPAGE-001 시안의 회원(원재, wonjae@example.com)과 본 작품 수를 채운다.
 */

const DAY = 24 * 60 * 60 * 1000;
const work = (contentId: string, title: string, poster: string, releaseYear: number): ActivityWork => ({
  contentId,
  title,
  posterUrl: `/assets/figma/home/${poster}`,
  releaseYear,
});

const commute = work('demo-commute', '출근은 내일', 'poster-6.webp', 2025);
const squid = work('demo-squid', '오징어 게임', 'poster-7.webp', 2021);
const parasite = work('demo-parasite', '기생충', 'poster-1.webp', 2019);
const deadline = work('demo-deadline', '데드라인', 'poster-3.webp', 2024);
const glory = work('demo-glory', '더 글로리', 'poster-5.webp', 2022);
const darkKnight = work('demo-dark-knight', '다크 나이트', 'poster-4.webp', 2008);

/** Figma EVAL-001·002: 보러 가기를 누른 작품 3편(대기)과 평가한 작품 3편(완료). 가장 최근 것은 어제 누른 ‘출근은 내일’ */
export function seedActivity() {
  clearActivity();
  const now = Date.now();
  const at = (days: number) => now - days * DAY;
  activityStore.setState({
    watched: {
      [parasite.contentId]: { ...parasite, at: at(14) },
      [squid.contentId]: { ...squid, at: at(8) },
      [commute.contentId]: { ...commute, at: at(1) },
    },
    ratings: {
      [deadline.contentId]: { ...deadline, rating: 4, review: '퇴근길에 한 화씩 끊어 보기 딱 좋았어요.', at: at(20) },
      [glory.contentId]: { ...glory, rating: 3, review: '호불호는 있겠지만 연출과 연기가 탄탄해서 끝까지 보게 돼요.', at: at(25) },
      [darkKnight.contentId]: { ...darkKnight, rating: 4, review: '다시 봐도 장면은 압도적이에요.', at: at(30) },
    },
    wishes: {
      [parasite.contentId]: { ...parasite, at: at(3) },
      [glory.contentId]: { ...glory, at: at(5) },
    },
    dismissed: {},
    bannerHidden: {},
  });
}

export function seedMyPageMember() {
  const user = mockState.users.find((item) => item.userId === seedUser.userId);
  if (user) Object.assign(user, { nickname: '원재', email: 'wonjae@example.com' });
  mockState.watched = contents.slice(0, 3).map(({ contentId }) => ({ contentId, ottProviderId: 'netflix', owner: seedUser.userId }));
  seedActivity();
}
