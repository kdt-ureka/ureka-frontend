import { describe, expect, it } from 'vitest';
import { hasAdminRole } from '@/features/auth/adminRole';

const encode = (claims: unknown): string =>
  `header.${btoa(JSON.stringify(claims)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')}.signature`;
const claims = () => ({ typ: 'access', exp: Math.floor(Date.now() / 1000) + 900, roles: ['USER', 'ADMIN'] });

describe('관리자 버튼 표시용 토큰 읽기', () => {
  it('access 토큰의 정확한 ADMIN 역할을 읽는다', () => {
    expect(hasAdminRole(encode(claims()))).toBe(true);
  });

  it.each([null, '', 'mock-access-token', 'a.invalid.c', 'a.b', '.e30.'])('읽을 수 없는 토큰 %s에는 표시하지 않는다', (value) => {
    expect(hasAdminRole(value)).toBe(false);
  });

  it.each([null, [], 'ADMIN', { roles: ['ADMIN'] }])('잘못된 페이로드 %j에는 표시하지 않는다', (value) => {
    expect(hasAdminRole(encode(value))).toBe(false);
  });

  it.each([
    { typ: 'guest' },
    { exp: 0 },
    { exp: '9999999999' },
    { roles: undefined },
    { roles: 'ADMIN' },
    { roles: ['admin'] },
    { roles: ['USER'] },
    { roles: ['ADMIN', 1] },
  ])('비회원·만료·역할 오류 %j에는 표시하지 않는다', (change) => {
    expect(hasAdminRole(encode({ ...claims(), ...change }))).toBe(false);
  });
});
