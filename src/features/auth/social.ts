import { API_ORIGIN, endpoints } from '@/app/api/contract';
import { PREVIEW_FEATURES } from '@/app/previewFeatures';

/** 서버(auth)가 받는 제공자. 카카오·애플은 서버에 없어 버튼을 내지 않는다 */
const SUPPORTED = ['google', 'naver'] as const;
export type LoginProvider = (typeof SUPPORTED)[number];

const RETURN_KEY = 'ureka.social.return';
const RECENT_KEY = 'ureka.social.recent';

const isLoginProvider = (value: string | null): value is LoginProvider => SUPPORTED.includes(value as LoginProvider);

/**
 * 버튼을 보일 제공자. 운영 빌드는 VITE_SOCIAL_PROVIDERS에 적은 것만 보인다(예: google,naver).
 * 서버에 키를 넣기 전에 버튼이 먼저 보이지 않게 하려고 기본은 없음이다. 개발 서버와 Storybook은 둘 다 보인다.
 */
export function loginProviders(): LoginProvider[] {
  const setting: string = import.meta.env.VITE_SOCIAL_PROVIDERS || (PREVIEW_FEATURES ? SUPPORTED.join(',') : '');
  const enabled = setting.split(',').map((name) => name.trim());
  return SUPPORTED.filter((provider) => enabled.includes(provider));
}

/** 제공자 화면으로 페이지가 통째로 넘어가면 라우터의 state가 사라진다. 돌아갈 곳만 이 탭에 적어 둔다 */
export function rememberReturn(state: unknown) {
  try {
    if (state == null) sessionStorage.removeItem(RETURN_KEY);
    else sessionStorage.setItem(RETURN_KEY, JSON.stringify(state));
  } catch {
    // 저장소가 막혀 있으면 로그인한 뒤 홈으로 간다
  }
}

export function readReturn(): unknown {
  try {
    return JSON.parse(sessionStorage.getItem(RETURN_KEY) ?? 'null');
  } catch {
    return null;
  }
}

export function rememberRecentProvider(provider: string | null) {
  if (!isLoginProvider(provider)) return;
  try {
    localStorage.setItem(RECENT_KEY, provider);
  } catch {
    // 배지만 안 보인다
  }
}

/** 이 브라우저에서 최근에 로그인한 소셜 계정. "최근에 사용했어요" 배지에 쓴다 */
export function recentProvider(): LoginProvider | null {
  try {
    const saved = localStorage.getItem(RECENT_KEY);
    return isLoginProvider(saved) ? saved : null;
  } catch {
    return null;
  }
}

/** fetch가 아니라 페이지 이동이다. 서버가 제공자 로그인 화면으로 보낸다 */
export function startSocialLogin(provider: LoginProvider, returnTo: unknown) {
  rememberReturn(returnTo);
  window.location.assign(`${API_ORIGIN}${endpoints.ssoAuthorize(provider)}`);
}

const RETRY = '소셜 로그인을 마치지 못했어요. 다시 시도해 주세요.';
const ERROR_MESSAGES: Record<string, string | null> = {
  // 사용자가 직접 취소했으므로 안내하지 않는다
  SSO_ACCESS_DENIED: null,
  SSO_PROVIDER_UNAVAILABLE: '지금은 이 소셜 로그인을 쓸 수 없어요. 다른 방법으로 로그인해 주세요.',
  SSO_ACCOUNT_UNAVAILABLE: '탈퇴 처리 중인 계정이라 로그인할 수 없어요.',
};

/** 콜백 주소의 error 값을 안내 문구로 바꾼다. null이면 안내하지 않는다 */
export const socialErrorMessage = (code: string | null) => (code !== null && code in ERROR_MESSAGES ? ERROR_MESSAGES[code] : RETRY);
