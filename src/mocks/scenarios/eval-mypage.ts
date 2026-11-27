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
