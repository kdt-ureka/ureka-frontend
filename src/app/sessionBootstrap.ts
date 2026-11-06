import type { QueryClient } from '@tanstack/react-query';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { resetSetup } from '@/features/persona/setupStore';
import { restoreSession, sessionStore, useSession } from './api/session';

type BootstrapStatus = 'restoring' | 'ready' | 'failed';

export const bootstrapStore = createStore<{ status: BootstrapStatus }>(() => ({ status: 'restoring' }));

let restoring: Promise<void> | null = null;

/** 앱 시작 때와 재시도 때 부른다. refresh는 회전하므로 진행 중이면 다시 보내지 않는다 */
export function startSessionRestore({ force = false }: { force?: boolean } = {}) {
  if (restoring) return restoring;
  bootstrapStore.setState({ status: 'restoring' });
  restoring = restoreSession({ force })
    .then(
      () => bootstrapStore.setState({ status: 'ready' }),
      () => bootstrapStore.setState({ status: 'failed' }),
    )
    .finally(() => {
      restoring = null;
    });
  return restoring;
}

// 복원은 실패했어도 로그인에 성공했으면 세션 상태는 다시 확실해진다
sessionStore.subscribe((state) => {
  if (state.accessToken && bootstrapStore.getState().status === 'failed') bootstrapStore.setState({ status: 'ready' });
});

export type SessionStatus = 'restoring' | 'member' | 'guest' | 'unknown';

/** unknown은 인증 서버 장애로 회원인지 모르는 상태다. 비회원으로 단정하지 않는다 */
export function useSessionStatus(): SessionStatus {
  const isMember = useSession((state) => Boolean(state.accessToken));
  const status = useStore(bootstrapStore, (state) => state.status);
  if (isMember) return 'member';
  if (status === 'restoring') return 'restoring';
  return status === 'failed' ? 'unknown' : 'guest';
}

/**
 * 로그인 주체가 바뀌면 이전 사람의 캐시를 버리고 열려 있는 화면은 새 주체로 다시 읽는다.
 * 작성 중이던 커스텀 설정도 이전 사람의 것이라 함께 버린다.
 * clear는 관찰 중인 쿼리를 다시 읽지 않아 로딩에 멈추므로 쓰지 않는다. 토큰 갱신은 주체 변경이 아니다.
 */
export function syncQueriesWithSession(queryClient: QueryClient) {
  return sessionStore.subscribe((state, previous) => {
    if (Boolean(state.accessToken) === Boolean(previous.accessToken)) return;
    if (!state.accessToken) resetSetup();
    void queryClient.resetQueries();
  });
}
