import { createStore } from 'zustand/vanilla';

type NoticeShape = 'default' | 'pill';

/** 화면을 옮겨도 남아야 하는 짧은 안내. 로그인 유도, 탈퇴 완료 등에 쓴다 */
export const noticeStore = createStore<{ message: string | null; shape: NoticeShape }>(() => ({
  message: null,
  shape: 'default',
}));

export function notify(message: string, shape: NoticeShape = 'default') {
  noticeStore.setState({ message, shape });
}
