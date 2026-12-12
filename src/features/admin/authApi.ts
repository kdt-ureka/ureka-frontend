import { queryOptions } from '@tanstack/react-query';
import { readEnvelope } from '@/app/api/ApiError';
import { apiRequest } from '@/app/api/client';
import { rawFetch } from '@/app/api/session';

const AUTH = '/api/auth/v1/admin';

export interface Administrator {
  accountId: string;
  username: string;
  name: string;
  role: 'ADMIN' | 'SUPER_ADMIN';
}

interface AdminSession {
  admin: Administrator;
  passwordChangeRequired: boolean;
}

export interface AdminAccount extends Administrator {
  status: 'ACTIVE' | 'DISABLED';
  createdAt: string;
  lastLoginAt: string | null;
}

export async function adminLogin(username: string, password: string) {
  const response = await rawFetch(AUTH + '/login', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return readEnvelope<AdminSession & { accessToken: string; expiresAt: string }>(response);
}

export const adminSessionQuery = queryOptions({
  queryKey: ['admin-session'],
  queryFn: ({ signal }) => apiRequest<AdminSession>(AUTH + '/me', { signal }),
  retry: false,
});

export const changeAdminPassword = (newPassword: string) => apiRequest<void>(AUTH + '/password', { method: 'POST', body: { newPassword } });

export const adminAccountsQuery = queryOptions({
  queryKey: ['admin', 'accounts'],
  queryFn: async ({ signal }) => (await apiRequest<{ items: AdminAccount[] }>(AUTH + '/accounts', { signal })).items,
  retry: false,
});

export const createAdminAccount = (body: { username: string; name: string; temporaryPassword?: string }) =>
  apiRequest<{ account: AdminAccount; temporaryPassword: string }>(AUTH + '/accounts', { method: 'POST', body });

const accountPath = (accountId: string) => AUTH + '/accounts/' + encodeURIComponent(accountId);

export const updateAdminStatus = (accountId: string, status: AdminAccount['status']) =>
  apiRequest<{ account: AdminAccount }>(accountPath(accountId), { method: 'PATCH', body: { status } });

export const deleteAdminAccount = (accountId: string) => apiRequest<void>(accountPath(accountId), { method: 'DELETE' });

/** API-AUTH-023 회원 목록(보기만). 일반 회원만 나오고, 이메일은 앞 두 글자만 온다 */
export interface MemberRow {
  userId: string;
  username: string | null;
  nickname: string | null;
  emailMasked: string | null;
  provider: string;
  status: 'PENDING_SIGNUP' | 'ACTIVE' | 'WITHDRAWING';
  createdAt: string;
}

interface MembersPage {
  items: MemberRow[];
  nextCursor: string | null;
  /** 전체 회원 수. 검색과 상관없다 */
  counts: { total: number };
}

/** 페이지 나누기 화면이 시안에 없어 한 번에 서버 최대치(100명)까지 읽는다 */
const MEMBERS_LIMIT = 100;

export const adminMembersQuery = (query: string) =>
  queryOptions({
    queryKey: ['admin', 'members', query],
    queryFn: ({ signal }) => {
      const params = new URLSearchParams({ limit: String(MEMBERS_LIMIT) });
      if (query) params.set('query', query);
      return apiRequest<MembersPage>(`${AUTH}/users?${params.toString()}`, { signal });
    },
    retry: false,
  });
