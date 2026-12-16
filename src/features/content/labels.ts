// 작품 상세 화면 표기(Figma CONTENT-001 5345:25763)

/** Figma CONTENT-001: 1시간 25분 · 2시간 · 28분 */
export function runtimeLabel(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours ? `${hours}시간` : null, rest || !hours ? `${rest}분` : null].filter(Boolean).join(' ');
}

/** 관람 등급. 시안의 메타 줄은 ‘12세 이상’, 작품 정보는 ‘12세 이상 관람가’. 모르는 값은 그대로 둔다 */
export function certificationLabel(value: string, full: boolean) {
  if (/^all$|^전체/i.test(value)) return full ? '전체 관람가' : '전체';
  if (value === '18' || value === '19') return '청소년 관람불가';
  if (/^\d+$/.test(value)) return full ? `${value}세 이상 관람가` : `${value}세 이상`;
  return value;
}

/** 공개 홈·발견에 노출할 수 있는 국내 관람등급만 허용한다. */
export function isPublicShowcaseRating(certification?: string | null) {
  const rating = certification?.normalize('NFKC').replace(/\s+/g, '');
  return rating !== undefined && /^(?:all|전체(?:관람가)?|(?:7|12|15)(?:세(?:이상(?:관람가)?)?)?)$/i.test(rating);
}

/** 청소년 관람불가로 확인된 등급. 등급이 없거나 모르는 값이면 false. */
export function isRestrictedRating(certification?: string | null) {
  const rating = certification?.normalize('NFKC').replace(/\s+/g, '');
  return rating !== undefined && /^(?:18|19|(?:18|19)세(?:이상)?(?:관람가)?|청소년관람불가)$/.test(rating);
}
