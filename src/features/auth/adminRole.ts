/** 버튼 표시용으로만 읽는다. 토큰의 서명·실제 API 권한은 서버가 검증한다. */
export function hasAdminRole(accessToken: string | null): boolean {
  if (!accessToken) return false;
  try {
    const parts = accessToken.split('.');
    if (parts.length !== 3 || parts.some((part) => !part)) return false;
    const payload: unknown = JSON.parse(atob(parts[1].replaceAll('-', '+').replaceAll('_', '/')));
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return false;
    const claims = payload as Record<string, unknown>;
    return (
      claims.typ === 'access' &&
      typeof claims.exp === 'number' &&
      Number.isFinite(claims.exp) &&
      claims.exp > Date.now() / 1000 &&
      Array.isArray(claims.roles) &&
      claims.roles.every((role: unknown) => typeof role === 'string') &&
      claims.roles.includes('ADMIN')
    );
  } catch {
    return false;
  }
}
