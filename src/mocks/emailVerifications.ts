/** 가짜 API 전용. 인증 기록은 브라우저 저장소에 저장하지 않는다. */
interface MockVerification {
  id: string;
  email: string;
  issuedAt: number;
  expiresAt: number;
  token?: string;
  invalidated: boolean;
  consumed: boolean;
}

export const mockEmailVerifications = new Map<string, MockVerification>();
export const resetMockEmailVerifications = () => mockEmailVerifications.clear();

export function mockProof(email: string, token: string) {
  return [...mockEmailVerifications.values()].find(
    (item) => item.email === email && item.token === token && !item.invalidated && !item.consumed && Date.now() < item.expiresAt,
  );
}
