/**
 * 약관 변경 안내를 이 브라우저에서 마지막으로 확인한 시각.
 * 기록이 없는 브라우저는 "지금"이 아니라 아래 BASELINE부터 본다. 지금으로 잡으면 이미 효력이 생긴 변경(배포가 먼저 끝난 뒤
 * 처음 접속한 기존 회원의 안내)을 영영 놓친다. 안내가 필요한 변경(change_summary가 있는 판)보다 이른 시각이어야 한다.
 */
export const TERMS_SEEN_KEY = 'ureka.termsSeenAt';
export const TERMS_BASELINE = '2026-12-19T00:00:00Z';

export function readTermsSeen(): string | null {
  try {
    return localStorage.getItem(TERMS_SEEN_KEY);
  } catch {
    return null;
  }
}

export function writeTermsSeen(value: string) {
  try {
    localStorage.setItem(TERMS_SEEN_KEY, value);
  } catch {
    // 저장이 막힌 브라우저에서는 다음 방문에 다시 안내한다
  }
}

/** 방금 가입하며 최신 약관에 동의한 브라우저는 지난 변경을 다시 안내받지 않는다 */
export function markTermsSeenNow() {
  writeTermsSeen(new Date().toISOString());
}
