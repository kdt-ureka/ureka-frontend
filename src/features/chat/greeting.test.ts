import { describe, expect, it } from 'vitest';
import { greeting } from './greeting';

describe('greeting', () => {
  it.each([
    [5, '즐거운 아침입니다.'],
    [11, '즐거운 아침입니다.'],
    [12, '즐거운 오후입니다.'],
    [17, '즐거운 오후입니다.'],
    [18, '즐거운 저녁입니다.'],
    [4, '즐거운 저녁입니다.'],
  ])('%i시', (hour, text) => {
    expect(greeting(hour)).toBe(text);
  });
});
