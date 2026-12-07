/**
 * 마이페이지 ‘취향 분석’ 워드 클라우드 배치(#116).
 * 키워드와 중요도(1 가장 큼 ~ 5 가장 작음)를 받아 Figma MYPAGE-001(5345:26247)의 글자 단계로 크기를 정하고,
 * 199×103 영역 가운데부터 타원 나선을 따라 겹치지 않는 첫 자리에 놓는다. 자리가 없으면 그 키워드는 뺀다.
 * 키워드 API가 아직 없어 입력 모양(word + weight)은 가정이다(PR 요청사항)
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

export const CLOUD_BOX = { width: 199, height: 103 } as const;

export interface PlacedKeyword extends CloudKeyword {
  /** 줄 상자 왼쪽 위(px, 영역 기준) */
  left: number;
  top: number;
}

/** 글자 폭을 잰다. 캔버스를 못 쓰면(테스트 환경 등) 한글 한 글자를 글자 크기만큼으로 어림한다 */
export type Measure = (word: string, weight: CloudWeight) => number;

export function estimateWidth(word: string, weight: CloudWeight) {
  const step = CLOUD_STEPS[weight];
  const units = Array.from(word).reduce((sum, char) => sum + (char === ' ' ? 0.3 : /[ㄱ-힝]/.test(char) ? 1 : 0.6), 0);
  return units * step.size * (1 + step.tracking);
}

export function canvasMeasure(): Measure {
  const context = typeof document === 'undefined' ? null : document.createElement('canvas').getContext?.('2d');
  if (!context) return estimateWidth;
  return (word, weight) => {
    const step = CLOUD_STEPS[weight];
    context.font = `${step.bold ? 700 : 400} ${step.size}px "Noto Sans KR", system-ui, sans-serif`;
    return context.measureText(word).width + Array.from(word).length * step.size * step.tracking;
  };
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 글자 사이 여백: 옆 8 · 위아래 2 (Figma 5345:26247의 키워드 간격에 맞춘 값) */
const GAP_X = 8;
const GAP_Y = 2;
const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w + GAP_X && b.x < a.x + a.w + GAP_X && a.y < b.y + b.h + GAP_Y && b.y < a.y + a.h + GAP_Y;

export function layoutCloud(keywords: readonly CloudKeyword[], measure: Measure = estimateWidth, box = CLOUD_BOX): PlacedKeyword[] {
  const cx = box.width / 2;
  const cy = box.height / 2;
  const stretch = box.width / box.height;
  const placed: Array<{ keyword: CloudKeyword; rect: Rect }> = [];
  // 큰 글자부터 놓아야 가운데를 차지한다. 같은 단계는 받은 순서를 지킨다
  const ordered = [...keywords]
    .map((keyword, index) => ({ keyword, index }))
    .sort((a, b) => a.keyword.weight - b.keyword.weight || a.index - b.index);

  for (const { keyword } of ordered) {
    const step = CLOUD_STEPS[keyword.weight];
    // 겹침은 글자 모양 높이(크기의 0.95배, 한글 글자 몸)로 판단하고, 줄 상자는 그 가운데에 둔다
    const w = measure(keyword.word, keyword.weight);
    const h = step.size * 0.95;
    for (let t = 0; t < 80; t += 0.05) {
      const radius = 0.9 * t;
      const rect = { x: cx + radius * stretch * Math.cos(t) - w / 2, y: cy + radius * Math.sin(t) - h / 2, w, h };
      const inside = rect.x >= 0 && rect.y >= 0 && rect.x + w <= box.width && rect.y + h <= box.height;
      if (inside && placed.every((item) => !overlaps(item.rect, rect))) {
        placed.push({ keyword, rect });
        break;
      }
    }
  }

  return placed.map(({ keyword, rect }) => ({
    ...keyword,
    left: Math.round(rect.x * 100) / 100,
    top: Math.round((rect.y - (CLOUD_STEPS[keyword.weight].lineHeight - rect.h) / 2) * 100) / 100,
  }));
}

/** 장르별 빛 색. #116에서 로맨스(레드)만 정해졌고 다른 장르는 추후 전달 → 정해지지 않은 장르는 빛을 끈다 */
export const GENRE_GLOW: Record<string, string> = {
  romance: 'rgb(255 73 73 / 14%)',
};
