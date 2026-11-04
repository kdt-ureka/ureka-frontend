function partOfDay(hour: number) {
  if (hour >= 5 && hour < 12) return '아침';
  if (hour >= 12 && hour < 18) return '오후';
  return '저녁';
}

export const greeting = (hour: number) => `즐거운 ${partOfDay(hour)}입니다.`;
