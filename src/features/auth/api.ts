import { queryOptions } from '@tanstack/react-query';
import { readEnvelope } from '@/app/api/ApiError';
import { withBotCheck } from '@/app/api/botCheck';
import { apiRequest } from '@/app/api/client';
import { endpoints, type Agreement, type AuthResult, type Term, type TermChange, type User } from '@/app/api/contract';
import { rawFetch } from '@/app/api/session';
import { markTermsSeenNow } from './termsSeen';

export const meQuery = queryOptions({
  queryKey: ['me'],
  queryFn: async ({ signal }) => (await apiRequest<{ user: User }>(endpoints.me, { signal })).user,
});

export const termsQuery = queryOptions({
  queryKey: ['terms'],
  queryFn: async ({ signal }) => (await apiRequest<{ items: Term[] }>(endpoints.terms, { signal })).items,
});

export const termChangesQuery = (after: string) =>
  queryOptions({
    queryKey: ['term-changes', after],
    queryFn: async ({ signal }) =>
      (await apiRequest<{ items: TermChange[] }>(`${endpoints.termChanges}?${new URLSearchParams({ after })}`, { signal })).items,
    retry: false,
  });

/** 로그인과 가입 응답이 refresh 쿠키를 심으므로 다른 오리진에서도 쿠키를 받도록 include로 보낸다 */
async function postWithCookie<T>(path: string, body: unknown): Promise<T> {
  const response = await rawFetch(path, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return readEnvelope<T>(response);
}

export const login = (body: { loginId: string; password: string }) => postWithCookie<AuthResult>(endpoints.login, body);

export interface SignupRequest {
  username: string;
  nickname: string;
  password: string;
  email: string;
  emailVerificationToken: string;
  agreements: Agreement[];
}

export const signup = async (body: SignupRequest) => {
  const result = await postWithCookie<AuthResult>(endpoints.users, body);
  markTermsSeenNow();
  return result;
};

/** 소셜 로그인으로 처음 온 사람의 가입을 끝낸다. 누구인지는 콜백이 심은 쿠키로 안다 */
export const socialSignup = async (body: { nickname: string; agreements: Agreement[] }) => {
  const result = await postWithCookie<AuthResult>(endpoints.ssoSignup, body);
  markTermsSeenNow();
  return result;
};

export function checkAvailability(field: 'USERNAME' | 'NICKNAME', value: string) {
  const query = new URLSearchParams({ field, value });
  return apiRequest<{ field: string; available: boolean }>(`${endpoints.accountAvailability}?${query}`);
}

/** 인증 메일 발송. 봇 가드가 선 자리라 확인 토큰을 같이 보낸다 (auth#44) */
export const sendEmailCode = (email: string, signal?: AbortSignal) =>
  withBotCheck((turnstileToken) =>
    apiRequest<{ verificationId: string; expiresAt: string }>(endpoints.emailVerifications, {
      method: 'POST',
      body: turnstileToken ? { email, turnstileToken } : { email },
      signal,
    }),
  );

export const confirmEmailCode = (verificationId: string, code: string, signal?: AbortSignal) =>
  apiRequest<{ emailVerificationToken: string; expiresAt: string }>(endpoints.emailVerificationConfirmation(verificationId), {
    method: 'POST',
    body: { code },
    signal,
  });

export const updateNickname = async (nickname: string) =>
  (await apiRequest<{ user: User }>(endpoints.me, { method: 'PATCH', body: { nickname } })).user;

export const activityQuery = queryOptions({
  queryKey: ['activity'],
  queryFn: ({ signal }) => apiRequest<{ watchedCount: number }>(endpoints.activity, { signal }),
});

/** 본인 확인 값이 틀리면 400이고 details에 틀린 칸이 온다 (API-AUTH-009) */
export const withdraw = (body: { email: string; password: string }) => apiRequest<void>(endpoints.me, { method: 'DELETE', body });

/** 복구 API는 로그인 상태에 의존하지 않는다. 증명 토큰은 본문으로만 보낸다. */
async function recoveryPost<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const response = await rawFetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  return readEnvelope<T>(response, signal);
}

export const lookupUsername = (body: { email: string; emailVerificationToken: string }, signal?: AbortSignal) =>
  recoveryPost<{ username: string }>(endpoints.usernameLookups, body, signal);

export const resetPassword = (body: { email: string; emailVerificationToken: string; newPassword: string }, signal?: AbortSignal) =>
  recoveryPost<void>(endpoints.passwordResets, body, signal);
