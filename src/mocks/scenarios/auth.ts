import { noticeStore } from '@/app/notice';
import { mockState } from '../state';

/** Figma ② 로그인·회원가입 시안에 나오는 계정. 가짜 API 전용 값이다 */
export const RECOVERY_EMAIL = 'example@eureka.com';
export const RECOVERY_USERNAME = 'eureka_wonjae';

/** 아이디 찾기·비밀번호 재설정 스토리: 시안의 이메일로 가입한 계정을 하나 둔다 */
export function seedRecoveryAccount() {
  mockState.users.push({
    userId: 'story-recovery-user',
    username: RECOVERY_USERNAME,
    nickname: '확인용',
    email: RECOVERY_EMAIL,
    password: 'OldPassword123!',
  });
}

/** AUTH-003 재설정 완료: 비밀번호를 바꾼 뒤 로그인 화면에 뜨는 안내 */
export function seedPasswordChangedNotice() {
  seedRecoveryAccount();
  noticeStore.setState({ message: '비밀번호를 바꿨어요. 모든 기기에서 로그아웃됐으니 새 비밀번호로 다시 로그인해 주세요.' });
}
