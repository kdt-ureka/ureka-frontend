import { createStore } from 'zustand/vanilla';
import { useStore } from 'zustand';
import { ApiError } from './ApiError';

/**
 * 봇 확인(Cloudflare Turnstile) 토큰을 받아 온다 (auth#44).
 * 비회원 토큰을 새로 받을 때 ensureGuestToken()만 부른다. 화면들은 이 파일을 몰라도 된다.
 * 사이트 키가 없으면 확인을 건너뛴다. 서버 스위치(TURNSTILE_ENABLED)와 짝이다.
 */
export const turnstileSiteKey = (): string => import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '';

interface BotCheckState {
  /** true면 BotCheckHost가 위젯을 돌린다. 평소에는 화면에 아무것도 보이지 않는다 */
  open: boolean;
  /** Cloudflare가 체크가 필요하다고 할 때만 true. 이때만 확인 창을 띄운다 */
  needsInteraction: boolean;
  /** 확인 창 안에 체크박스가 그려졌는지. 그 전까지 창은 '불러오는 중'을 보여 준다 */
  checkboxShown: boolean;
}

export const botCheckStore = createStore<BotCheckState>(() => ({ open: false, needsInteraction: false, checkboxShown: false }));
export const useBotCheck = <T>(selector: (state: BotCheckState) => T) => useStore(botCheckStore, selector);

let waiting: { resolve: (token: string) => void; reject: (error: ApiError) => void } | null = null;

/** 사이트 키가 없으면 null이다. 있으면 확인 창을 띄우고 위젯이 준 토큰을 돌려준다 */
export function requestBotCheckToken(): Promise<string | null> {
  if (!turnstileSiteKey()) return Promise.resolve(null);
  // 앞선 확인이 끝나지 않았으면 그 결과를 버리고 새로 받는다. 토큰은 한 번만 쓸 수 있다
  waiting?.reject(botCheckCancelled());
  return new Promise<string>((resolve, reject) => {
    waiting = { resolve, reject };
    botCheckStore.setState({ open: true, needsInteraction: false, checkboxShown: false });
  });
}

/**
 * 봇 가드가 선 API를 부를 때 쓴다 (인증 메일 발송 등).
 * 확인 토큰을 받아 send에 넘기고, 서버가 AUTH_BOT_CHECK_FAILED(400)를 주면 새 토큰으로 딱 한 번만 다시 보낸다.
 * 사이트 키가 없으면 토큰은 null이고 확인 창도 뜨지 않는다.
 */
export async function withBotCheck<T>(send: (turnstileToken: string | null) => Promise<T>): Promise<T> {
  try {
    return await send(await requestBotCheckToken());
  } catch (error) {
    const rejected = error instanceof ApiError && error.code === 'AUTH_BOT_CHECK_FAILED';
    if (!rejected || !turnstileSiteKey()) throw error;
    return send(await requestBotCheckToken());
  }
}

/** BotCheckHost가 부른다. Cloudflare가 체크박스를 보여 줘야 한다고 하면 확인 창을 연다 */
export function showBotCheckDialog() {
  if (waiting) botCheckStore.setState({ needsInteraction: true, checkboxShown: false });
}

/** BotCheckHost가 부른다. 확인 창 안의 위젯이 체크박스를 보여 주기 직전이다 */
export function markCheckboxShown() {
  if (waiting) botCheckStore.setState({ checkboxShown: true });
}

/** BotCheckHost가 위젯 결과를 넘긴다 */
export function settleBotCheck(result: { token: string } | { error: ApiError }) {
  const current = waiting;
  waiting = null;
  botCheckStore.setState({ open: false, needsInteraction: false, checkboxShown: false });
  if (!current) return;
  if ('token' in result) current.resolve(result.token);
  else current.reject(result.error);
}

/** 위젯을 불러오지 못했거나(광고 차단, 네트워크) Cloudflare 쪽 오류다. 503처럼 재시도 안내를 한다 */
export const botCheckUnavailable = () =>
  new ApiError({ status: 0, code: 'BOT_CHECK_UNAVAILABLE', message: '사람 확인을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.' });

export const botCheckCancelled = () => new ApiError({ status: 0, code: 'BOT_CHECK_CANCELLED', message: '사람 확인이 취소됐어요.' });
