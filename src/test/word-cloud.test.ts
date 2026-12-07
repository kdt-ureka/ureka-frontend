import { describe, expect, it } from 'vitest';
import { CLOUD_BOX, CLOUD_STEPS, estimateWidth, layoutCloud, type CloudKeyword } from '@/features/mypage/wordCloud';

const rectOf = (item: ReturnType<typeof layoutCloud>[number]) => {
  const step = CLOUD_STEPS[item.weight];
  const h = step.size * 0.95;
  return { x: item.left, y: item.top + (step.lineHeight - h) / 2, w: estimateWidth(item.word, item.weight), h };
};

describe('취향 분석 워드 클라우드 배치 (#116)', () => {
  const sample: CloudKeyword[] = [
    { word: '첫사랑', weight: 1 },
    { word: '로맨스', weight: 1 },
    { word: '청춘', weight: 1 },
    { word: '한국', weight: 2 },
    { word: '사랑', weight: 3 },
    { word: '그리움', weight: 4 },
    { word: '명작', weight: 5 },
    { word: '재회', weight: 5 },
    { word: '낭만', weight: 5 },
    { word: '그 시절', weight: 5 },
  ];

  it('키워드가 영역 안에 서로 겹치지 않게 놓인다', () => {
    const placed = layoutCloud(sample);
    expect(placed).toHaveLength(sample.length);
    const rects = placed.map(rectOf);
    for (const [i, a] of rects.entries()) {
      expect(a.x).toBeGreaterThanOrEqual(0);
      expect(a.y).toBeGreaterThanOrEqual(-0.01);
      expect(a.x + a.w).toBeLessThanOrEqual(CLOUD_BOX.width + 0.01);
      expect(a.y + a.h).toBeLessThanOrEqual(CLOUD_BOX.height + 0.01);
      for (const b of rects.slice(i + 1)) {
        const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
        expect(apart).toBe(true);
      }
    }
  });

  it('키워드가 바뀌면 배치도 새로 정해지고, 가장 중요한 키워드가 가운데 가까이 온다', () => {
    const placed = layoutCloud([
      { word: '작은말', weight: 5 },
      { word: '스릴러', weight: 1 },
      { word: '반전', weight: 2 },
    ]);
    expect(placed.map((item) => item.word)).toEqual(['스릴러', '반전', '작은말']);
    const first = rectOf(placed[0]);
    expect(Math.abs(first.x + first.w / 2 - CLOUD_BOX.width / 2)).toBeLessThan(5);
  });

  it('자리가 모자라면 덜 중요한 키워드부터 뺀다', () => {
    const many = Array.from({ length: 40 }, (_, i) => ({ word: `키워드${i}`, weight: (i < 5 ? 1 : 3) as 1 | 3 }));
    const placed = layoutCloud(many);
    expect(placed.length).toBeLessThan(many.length);
    expect(placed.length).toBeGreaterThan(0);
    expect(placed[0].word).toBe('키워드0');
  });
});
