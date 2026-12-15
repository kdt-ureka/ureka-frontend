import { contents, seedUser } from '@/mocks/data';
import { mockState } from '@/mocks/state';

/**
 * 평가·마이페이지 스토리용 가짜 데이터. PageStory가 열 때마다 mockState를 초기화한 뒤 부르므로 다른 스토리로 새지 않는다.
 * Figma MYPAGE-001 시안의 회원(원재, wonjae@example.com)과 본 작품 수를 채운다.
 */
export function seedMyPageMember() {
  const user = mockState.users.find((item) => item.userId === seedUser.userId);
  if (user) Object.assign(user, { nickname: '원재', email: 'wonjae@example.com' });
  mockState.watched = contents.slice(0, 3).map(({ contentId }) => ({ contentId, ottProviderId: 'netflix', owner: seedUser.userId }));
}

/** 평가 스토리용: 추천받아 보러 간 작품 4편(평가 대기)과 데드라인 평가 1편(평가 완료) */
export function seedEvaluationMember() {
  const owner = seedUser.userId;
  const at = (day: number) => `2026-10-${String(day).padStart(2, '0')}T12:00:00+09:00`;
  mockState.ratingClicks[owner] = { 'content-1': at(28), 'content-2': at(24), 'content-4': at(15), 'content-5': at(10) };
  mockState.ratings[owner] = {
    'content-3': { contentId: 'content-3', rating: 4, reviewText: '퇴근길에 한 화씩 끊어 보기 딱 좋았어요.', createdAt: at(1), updatedAt: at(1) },
  };
}
