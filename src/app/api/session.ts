import { useStore } from 'zustand';
import { clearActivity } from '../activity';
import { createStore } from 'zustand/vanilla';
import { ApiError, invalidResponse, readEnvelope } from './ApiError';
import { requestBotCheckToken, turnstileSiteKey } from './botCheck';
import { API_ORIGIN, endpoints, type AccessToken } from './contract';

const GUEST_TOKEN_KEY = 'ureka.guestToken';
const REFRESH_LOCK = 'ureka.refresh';
const CHANNEL_NAME = 'ureka.session';
const REFRESH_COOLDOWN_MS = 30_000;
const REFRESH_TIMEOUT_MS = 10_000;
const REFRESH_LOCK_TIMEOUT_MS = 15_000;
/** 앞선 탭의 새 토큰 메시지가 도착할 시간. 쿠키 회전이 탭 사이에 겹치지 않게 하는 안전장치다 */
const LOCK_SETTLE_MS = 20;
/** 서버의 재사용 유예 10초 안에 끝나도록 잡는다. 넘기면 토큰 계열이 폐기된다 */
const REFRESH_IN_PROGRESS_RETRIES = 3;
const REFRESH_IN_PROGRESS_DELAY_MS = 500;
/** 다시 받아도 살릴 수 없는 액세스 토큰 */
const DEAD_TOKEN_CODES: ReadonlySet<string> = new Set(['AUTH_UNAUTHORIZED', 'AUTH_REFRESH_TOKEN_EXPIRED', 'AUTH_REFRESH_TOKEN_INVALID']);

function readStoredGuestToken() {
  try {
    return sessionStorage.getItem(GUEST_TOKEN_KEY);
  } catch {
    return null;
  }
}

function storeGuestToken(token: string | null) {
  try {
    if (token) sessionStorage.setItem(GUEST_TOKEN_KEY, token);
    else sessionStorage.removeItem(GUEST_TOKEN_KEY);
  } catch {
    // 저장소가 막힌 브라우저에서는 메모리 값만으로 동작한다
  }
}

interface SessionState {
  /** 메모리에만 둔다. refreshToken은 HttpOnly 쿠키라 JS에서 다루지 않는다 */
  accessToken: string | null;
  guestToken: string | null;
}

export const sessionStore = createStore<SessionState>(() => ({ accessToken: null, guestToken: readStoredGuestToken() }));

export function useSession<T>(selector: (state: SessionState) => T): T {
  return useStore(sessionStore, selector);
}

function setGuestToken(guestToken: string | null) {
  storeGuestToken(guestToken);
  sessionStore.setState({ guestToken });
}

/** 로그인과 로그아웃마다 올린다. 값이 달라졌으면 진행 중이던 인증 작업의 결과는 버린다 */
let generation = 0;
let refreshing: Promise<string> | null = null;
let issuingGuest: Promise<string> | null = null;
let refreshBlockedUntil = 0;
let lastRefreshError: ApiError | null = null;

function resetAuthWork() {
  generation += 1;
  refreshing = null;
  issuingGuest = null;
  refreshBlockedUntil = 0;
  lastRefreshError = null;
}

/** 인증 작업의 결과가 지금 세션의 것인지 확인할 때 쓴다 */
export const getSessionGeneration = () => generation;

type SessionMessage = { type: 'access'; token: string } | { type: 'reset' };

const holdsMemberSession = () => Boolean(sessionStore.getState().accessToken || refreshing);

const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL_NAME);
(channel as { unref?: () => void } | null)?.unref?.();
if (channel) {
  channel.onmessage = ({ data }: MessageEvent<SessionMessage>) => {
    // 비회원 탭과 로그아웃한 탭은 회원 세션을 받지도 끊기지도 않는다
    if (!holdsMemberSession()) return;
    if (data.type === 'access') {
      sessionStore.setState({ accessToken: data.token });
    } else {
      resetAuthWork();
      sessionStore.setState({ accessToken: null });
    }
  };
}

function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
  if (!locks) return task();
  return locks.request(REFRESH_LOCK, { signal: AbortSignal.timeout(REFRESH_LOCK_TIMEOUT_MS) }, async () => {
    await new Promise((resolve) => setTimeout(resolve, LOCK_SETTLE_MS));
    return task();
  }) as Promise<T>;
}

/** 다른 사람이 만든 작업을 기다리는 동안에도 이 요청만 취소할 수 있게 한다 */
function abortable<T>(work: Promise<T>, signal?: AbortSignal | null): Promise<T> {
  if (!signal) return work;
  return new Promise<T>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const onAbort = () => reject(signal.reason);
    signal.addEventListener('abort', onAbort, { once: true });
    work.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });
}

/** 네트워크 실패를 ApiError로 통일한다. 사용자의 취소는 그대로 둔다 */
export async function rawFetch(path: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(`${API_ORIGIN}${path}`, init);
  } catch (error) {
    if (init?.signal?.aborted || (error instanceof DOMException && error.name === 'AbortError')) throw error;
    throw new ApiError({ status: 0, code: 'NETWORK_ERROR', message: '네트워크 연결을 확인해 주세요.' });
  }
}

export const sessionChanged = () => new ApiError({ status: 0, code: 'SESSION_CHANGED', message: '로그인 상태가 바뀌었어요.' });

async function isRefreshInProgress(response: Response) {
  return response.status === 409 && (await readErrorCode(response)) === 'AUTH_REFRESH_IN_PROGRESS';
}

/** 앞선 재발급이 막 끝나면 서버가 409를 준다. 새 쿠키가 이미 있으므로 잠시 뒤 다시 보낸다 */
async function postRefresh() {
  for (let attempt = 0; ; attempt += 1) {
    const response = await rawFetch(endpoints.tokenRefresh, {
      method: 'POST',
      credentials: 'include',
      signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
    });
    if (attempt === REFRESH_IN_PROGRESS_RETRIES || !(await isRefreshInProgress(response))) return response;
    await new Promise((resolve) => setTimeout(resolve, REFRESH_IN_PROGRESS_DELAY_MS));
  }
}

async function requestNewAccessToken(startedAt: number, tokenAtStart: string | null) {
  if (generation !== startedAt) throw sessionChanged();
  const current = sessionStore.getState().accessToken;
  if (current && current !== tokenAtStart) return current;

  const response = await postRefresh();
  const data = await readEnvelope<Partial<AccessToken> | undefined>(response);
  const accessToken = data?.accessToken;
  if (!accessToken) throw invalidResponse(response.status);
  if (generation !== startedAt) throw sessionChanged();
  sessionStore.setState({ accessToken });
  channel?.postMessage({ type: 'access', token: accessToken } satisfies SessionMessage);
  return accessToken;
}

/**
 * 같은 refresh를 두 번 쓰면 서버가 토큰 계열 전체를 폐기한다.
 * 그래서 탭 안에서는 하나로 묶고, 탭 사이는 Web Locks로 줄 세우며, 실패 직후에는 다시 보내지 않는다.
 */
function refreshAccessToken(): Promise<string> {
  if (lastRefreshError && Date.now() < refreshBlockedUntil) return Promise.reject(lastRefreshError);
  if (refreshing) return refreshing;

  const startedAt = generation;
  const tokenAtStart = sessionStore.getState().accessToken;
  const task: Promise<string> = withRefreshLock(() => requestNewAccessToken(startedAt, tokenAtStart))
    .catch((error: unknown) => {
      if (generation !== startedAt) throw sessionChanged();
      const timedOut = error instanceof DOMException && error.name === 'TimeoutError';
      if (!(error instanceof ApiError) && !timedOut) throw error;
      const failure = error instanceof ApiError ? error : undefined;
      if (failure?.status === 401) {
        if (sessionStore.getState().accessToken === tokenAtStart) sessionStore.setState({ accessToken: null });
        throw failure;
      }
      lastRefreshError = new ApiError({
        status: failure?.status ?? 0,
        code: 'SESSION_REFRESH_FAILED',
        message: '로그인 상태를 갱신하지 못했어요.',
        requestId: failure?.requestId,
      });
      refreshBlockedUntil = Date.now() + REFRESH_COOLDOWN_MS;
      throw lastRefreshError;
    })
    .finally(() => {
      if (refreshing === task) refreshing = null;
    });
  refreshing = task;
  return task;
}

function withToken(init: RequestInit, token: string | null): RequestInit {
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return { ...init, headers };
}

async function readErrorCode(response: Response) {
  return readEnvelope(response.clone()).then(
    () => undefined,
    (error: unknown) => (error instanceof ApiError ? error.code : undefined),
  );
}

/** 토큰을 붙여 보내고, 회원 토큰이 만료됐으면 갱신 후 1회만 다시 보낸다 */
export async function authorizedFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const startedAt = generation;
  const { accessToken, guestToken } = sessionStore.getState();
  const token = accessToken ?? guestToken;
  const response = await rawFetch(path, withToken(init, token));
  if (response.status !== 401 || !token || generation !== startedAt) return response;

  const code = await readErrorCode(response);
  const state = sessionStore.getState();

  if (!accessToken) {
    if (code === 'AUTH_TOKEN_EXPIRED' && state.guestToken === guestToken) setGuestToken(null);
    return response;
  }
  if (code !== 'AUTH_TOKEN_EXPIRED') {
    if (code && DEAD_TOKEN_CODES.has(code) && state.accessToken === accessToken) sessionStore.setState({ accessToken: null });
    return response;
  }
  if (!state.accessToken) return response;

  try {
    const fresh = state.accessToken !== accessToken ? state.accessToken : await abortable(refreshAccessToken(), init.signal);
    return await rawFetch(path, withToken(init, fresh));
  } catch (error) {
    if (error instanceof ApiError && error.code === 'SESSION_CHANGED') return response;
    throw error;
  }
}

/** 비회원 토큰은 여기서만 받는다. 봇 확인 토큰이 있으면 본문에 싣고, 없으면(확인 꺼짐) 지금처럼 본문 없이 보낸다 */
async function postGuestToken(): Promise<Response> {
  // 확인이 꺼져 있으면 기다리지 않고 바로 보낸다. 요청 순서까지 지금과 같게 둔다
  const turnstileToken = turnstileSiteKey() ? await requestBotCheckToken() : null;
  if (!turnstileToken) return rawFetch(endpoints.guestTokens, { method: 'POST' });
  return rawFetch(endpoints.guestTokens, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ turnstileToken }),
  });
}

export function ensureGuestToken(): Promise<string> {
  const { guestToken } = sessionStore.getState();
  if (guestToken) return Promise.resolve(guestToken);
  if (issuingGuest) return issuingGuest;

  const startedAt = generation;
  const task: Promise<string> = (async () => {
    let response = await postGuestToken();
    // 봇 확인 토큰이 만료됐거나 이미 쓰였으면 새로 받아 한 번만 다시 보낸다 (명세의 AUTH_TOKEN_EXPIRED와 같은 방식)
    // 사이트 키가 없으면 새 토큰도 없으므로 같은 요청을 되풀이하지 않는다
    const botCheckFailed = response.status === 400 && (await readErrorCode(response)) === 'AUTH_BOT_CHECK_FAILED';
    if (botCheckFailed && turnstileSiteKey()) response = await postGuestToken();
    const data = await readEnvelope<Partial<AccessToken> | undefined>(response);
    if (!data?.accessToken) throw invalidResponse(response.status);
    if (generation !== startedAt) throw sessionChanged();
    setGuestToken(data.accessToken);
    return data.accessToken;
  })().finally(() => {
    if (issuingGuest === task) issuingGuest = null;
  });
  issuingGuest = task;
  return task;
}

/** 로그인과 가입 성공 뒤 호출한다. 비회원 기록은 회원과 병합되지 않으므로 토큰을 지운다 */
export function signIn(accessToken: string) {
  resetAuthWork();
  setGuestToken(null);
  sessionStore.setState({ accessToken });
  channel?.postMessage({ type: 'reset' } satisfies SessionMessage);
}

export interface LogoutResult {
  /** false면 서버 폐기를 확인하지 못했다. 화면은 로그아웃 완료라고 단정하지 않는다 */
  remoteRevoked: boolean;
}

export async function logout(): Promise<LogoutResult> {
  // 서버가 만료 전 액세스 토큰도 바로 막도록 지우기 전에 잡아 둔다
  const { accessToken } = sessionStore.getState();
  resetAuthWork();
  clearActivity();
  sessionStore.setState({ accessToken: null });
  channel?.postMessage({ type: 'reset' } satisfies SessionMessage);

  try {
    const response = await rawFetch(endpoints.logout, withToken({ method: 'POST', credentials: 'include' }, accessToken));
    return { remoteRevoked: response.ok };
  } catch (error) {
    if (error instanceof ApiError) return { remoteRevoked: false };
    throw error;
  }
}

/** 앱 시작 시 refresh 쿠키로 로그인을 복원한다. 401은 비로그인일 뿐이고, 장애는 그대로 던진다 */
export async function restoreSession({ force = false }: { force?: boolean } = {}): Promise<boolean> {
  // 사용자가 직접 누른 재시도는 쿨다운을 기다리게 하지 않는다
  if (force) {
    refreshBlockedUntil = 0;
    lastRefreshError = null;
  }
  try {
    await refreshAccessToken();
    return true;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.code === 'SESSION_CHANGED')) return false;
    throw error;
  }
}
