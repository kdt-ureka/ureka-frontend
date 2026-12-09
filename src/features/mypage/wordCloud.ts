/**
 * 마이페이지 ‘취향 분석’ 워드 클라우드 배치(#116).
 * Figma MYPAGE-001(5345:26247)의 10자리(위치·글자 단계)를 틀로 쓴다. 키워드를 중요도(1 가장 큼 ~ 5 가장 작음) 순으로 세워
 * 시안의 큰 자리부터 차례로 채운다. 시안 키워드보다 길어 이웃과 겹치면 그 키워드만 같은 글자 단계로 빈자리를 찾아 옮기고,
 * 자리가 없거나 10개를 넘는 키워드는 뺀다. 키워드 API가 아직 없어 입력 모양(word + weight)은 가정이다(PR 요청사항)
 */

export type CloudWeight = 1 | 2 | 3 | 4 | 5;

export interface CloudKeyword {
  word: string;
  weight: CloudWeight;
}

/** Figma 글자 단계: 크기 · 줄 높이 · 굵기 · 자간(em) */
export const CLOUD_STEPS: Record<CloudWeight, { size: number; lineHeight: number; bold: boolean; tracking: number }> = {
  1: { size: 25.78, lineHeight: 35.45, bold: true, tracking: -0.015 },
  2: { size: 22.56, lineHeight: 30.62, bold: true, tracking: -0.015 },
  3: { size: 17.72, lineHeight: 24.17, bold: true, tracking: -0.02 },
  4: { size: 15.31, lineHeight: 19.34, bold: true, tracking: -0.02 },
  5: { size: 12.89, lineHeight: 20.95, bold: false, tracking: -0.005 },
};

/** Figma Group 71: 199.11 × 102.87 */
export const CLOUD_BOX = { width: 199.11, height: 102.87 } as const;

/** Figma 5345:26247 자리: 왼쪽 위(px)와 글자 단계. 단계가 큰 자리부터 시안 레이어 순서대로 */
export const CLOUD_SLOTS: ReadonlyArray<{ left: number; top: number; weight: CloudWeight }> = [
  { left: 47.53, top: 0, weight: 1 }, // 첫사랑
  { left: 66.87, top: 31.42, weight: 1 }, // 로맨스
  { left: 139.38, top: 66.87, weight: 1 }, // 청춘
  { left: 157.11, top: 33.03, weight: 2 }, // 한국
  { left: 49.95, top: 68.48, weight: 3 }, // 사랑
  { left: 0, top: 23.36, weight: 4 }, // 그리움
  { left: 130.52, top: 14.5, weight: 5 }, // 명작
  { left: 37.87, top: 42.7, weight: 5 }, // 재회
  { left: 160.33, top: 4.03, weight: 5 }, // 낭만
  { left: 91.85, top: 69.29, weight: 5 }, // 그 시절
];

export interface PlacedKeyword extends CloudKeyword {
  /** 줄 상자 왼쪽 위(px, 영역 기준) */
  left: number;
  top: number;
}

/** 글자 폭을 잰다. 캔버스를 못 쓰면(테스트 환경 등) 한글 한 글자를 글자 크기의 0.93배로 어림한다 */
export type Measure = (word: string, weight: CloudWeight) => number;

export function estimateWidth(word: string, weight: CloudWeight) {
  const step = CLOUD_STEPS[weight];
  // 한글 한 글자는 글자 크기의 0.93배(어림값. 펴진고딕 실제 폭은 약 0.95라 화면에서는 캔버스로 잰다), 공백 0.3, 그 밖 0.6
  const units = Array.from(word).reduce((sum, char) => sum + (char === ' ' ? 0.3 : /[ㄱ-힝]/.test(char) ? 0.93 : 0.6), 0);
  return units * step.size * (1 + step.tracking);
}

export function canvasMeasure(): Measure {
  const context = typeof document === 'undefined' ? null : document.createElement('canvas').getContext?.('2d');
  if (!context) return estimateWidth;
  return (word, weight) => {
    const step = CLOUD_STEPS[weight];
    // 화면 글꼴(--font-family-base: Outfit + 펴진고딕)과 같은 글꼴로 잰다
    context.font = `${step.bold ? 700 : 400} ${step.size}px Outfit, "Pyeojin Gothic", system-ui, sans-serif`;
    return context.measureText(word).width + Array.from(word).length * step.size * step.tracking;
  };
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 글자 사이 최소 여백: 옆 2 · 위아래 0 (시안 자리끼리는 겹치지 않는다) */
const GAP_X = 2;
const GAP_Y = 0;
const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w + GAP_X && b.x < a.x + a.w + GAP_X && a.y < b.y + b.h + GAP_Y && b.y < a.y + a.h + GAP_Y;

/** 줄 상자 왼쪽 위 → 겹침을 재는 글자 몸 상자(글자 크기의 0.95배 높이, 줄 상자 가운데) */
function bodyRect(left: number, top: number, width: number, weight: CloudWeight): Rect {
  const step = CLOUD_STEPS[weight];
  const h = step.size * 0.95;
  return { x: left, y: top + (step.lineHeight - h) / 2, w: width, h };
}

export function layoutCloud(keywords: readonly CloudKeyword[], measure: Measure = estimateWidth, box = CLOUD_BOX): PlacedKeyword[] {
  const inside = (rect: Rect) => rect.x >= 0 && rect.y >= 0 && rect.x + rect.w <= box.width + 0.5 && rect.y + rect.h <= box.height + 0.5;
  const fits = (rect: Rect, placed: Rect[]) => inside(rect) && placed.every((other) => !overlaps(other, rect));
  // 중요한 키워드가 큰 자리에 오도록 세운다. 같은 중요도는 받은 순서를 지킨다
  const ordered = [...keywords]
    .map((keyword, index) => ({ keyword, index }))
    .sort((a, b) => a.keyword.weight - b.keyword.weight || a.index - b.index)
    .slice(0, CLOUD_SLOTS.length);
  const rects: Rect[] = [];
  const result: PlacedKeyword[] = [];
  const later: Array<{ keyword: CloudKeyword; weight: CloudWeight }> = [];

  ordered.forEach(({ keyword }, index) => {
    const slot = CLOUD_SLOTS[index];
    const rect = bodyRect(slot.left, slot.top, measure(keyword.word, slot.weight), slot.weight);
    if (fits(rect, rects)) {
      rects.push(rect);
      result.push({ word: keyword.word, weight: slot.weight, left: slot.left, top: slot.top });
    } else {
      later.push({ keyword, weight: slot.weight });
    }
  });

  // 시안 자리에 안 맞는 키워드는 같은 단계로 가운데부터 타원 나선을 따라 빈자리를 찾는다
  const cx = box.width / 2;
  const cy = box.height / 2;
  const stretch = box.width / box.height;
  for (const { keyword, weight } of later) {
    const step = CLOUD_STEPS[weight];
    const w = measure(keyword.word, weight);
    const h = step.size * 0.95;
    for (let t = 0; t < 80; t += 0.05) {
      const radius = 0.9 * t;
      const rect = { x: cx + radius * stretch * Math.cos(t) - w / 2, y: cy + radius * Math.sin(t) - h / 2, w, h };
      if (fits(rect, rects)) {
        rects.push(rect);
        const top = rect.y - (step.lineHeight - h) / 2;
        result.push({ word: keyword.word, weight, left: Math.round(rect.x * 100) / 100, top: Math.round(top * 100) / 100 });
        break;
      }
    }
  }
  return result;
}

/** 장르별 빛 색. #116에서 로맨스(레드)만 정해졌고 다른 장르는 추후 전달 → 정해지지 않은 장르는 빛을 끈다 */
export const GENRE_GLOW: Record<string, string> = {
  romance: 'rgb(255 73 73 / 25%)', // PD 리뷰 #119(12/8): 14% → 25%
};
