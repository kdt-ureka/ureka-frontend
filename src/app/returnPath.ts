/** 로그인 화면으로 보낼 때 돌아올 주소를 넘긴다 */
export const returnState = (from: string, state?: unknown) => (state == null ? { from } : { from, state });

export const returnLocationStateOf = (state: unknown) => (state as { state?: unknown } | null)?.state;

const isInternal = (path: unknown): path is string => typeof path === 'string' && path.startsWith('/') && !path.startsWith('//');

/** 로그인 뒤 갈 곳. 이전 화면이 먼저고, 없으면 서버의 nextPath, 그것도 못 쓰면 홈이다 */
export function returnPathOf(state: unknown, nextPath?: string) {
  const from = (state as { from?: unknown } | null)?.from;
  if (isInternal(from)) return from;
  return isInternal(nextPath) ? nextPath : '/';
}
