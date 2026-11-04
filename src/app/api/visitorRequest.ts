import { ApiError } from './ApiError';
import { apiRequest, type ApiRequestOptions } from './client';
import { ensureGuestToken, sessionStore } from './session';

/** 명세의 인증 '선택' API. 회원이 아니면 비회원 토큰을 받아 보낸다 */
export async function visitorRequest<T>(path: string, options?: ApiRequestOptions): Promise<T> {
  const isGuest = () => !sessionStore.getState().accessToken;
  if (isGuest()) await ensureGuestToken();
  const guestTokenAtStart = isGuest() ? sessionStore.getState().guestToken : null;
  try {
    return await apiRequest<T>(path, options);
  } catch (error) {
    // 비회원 토큰이 만료·폐기됐으면 새로 받아 한 번만 다시 보낸다.
    const guestTokenInvalid = error instanceof ApiError && ['AUTH_TOKEN_EXPIRED', 'AUTH_UNAUTHORIZED'].includes(error.code);
    const tokenWasInvalidated =
      sessionStore.getState().guestToken === guestTokenAtStart ||
      (error instanceof ApiError && error.code === 'AUTH_TOKEN_EXPIRED' && sessionStore.getState().guestToken === null);
    if (!guestTokenInvalid || !isGuest() || !tokenWasInvalidated) throw error;
    sessionStore.setState({ guestToken: null });
    await ensureGuestToken();
    return apiRequest<T>(path, options);
  }
}
