import { createStore } from 'zustand/vanilla';

type NoticeToastType = 'success' | 'error';

/** 화면을 옮겨도 남아야 하는 짧은 안내. 로그인 유도, 탈퇴 완료 등에 쓴다 */
export const noticeStore = createStore<{ message: string | null; toastType: NoticeToastType | null }>(() => ({
  message: null,
  toastType: null,
}));

export function notify(message: string, toastType: NoticeToastType | null = null) {
  noticeStore.setState({ message, toastType });
}
