import { describe, expect, it } from 'vitest';
import { catalogs } from '@/mocks/data';
import { addPhrase, deriveConditions, hasPhrase, pickPhrase, removePhrase } from './presets';

describe('분류 문구', () => {
  it('입력 뒤에 공백으로 이어 붙인다', () => {
    expect(addPhrase('', '밥 먹으면서')).toBe('밥 먹으면서');
    expect(addPhrase('가볍게 볼 거', '밥 먹으면서')).toBe('가볍게 볼 거 밥 먹으면서');
    expect(addPhrase('가볍게 ', '밥 먹으면서')).toBe('가볍게 밥 먹으면서');
  });

  it('문구를 지우면서 공백을 정리한다', () => {
    expect(removePhrase('가볍게 볼 거 밥 먹으면서', '밥 먹으면서')).toBe('가볍게 볼 거');
    expect(removePhrase('밥 먹으면서 가볍게', '밥 먹으면서')).toBe('가볍게');
    expect(removePhrase('자기 전에 밥 먹으면서 볼 거', '밥 먹으면서')).toBe('자기 전에 볼 거');
  });

  it('같은 묶음에서는 하나만 고르고, 다시 누르면 풀며, 다른 조건은 남긴다', () => {
    const group = ['밥 먹으면서', '자기 전에'];
    expect(pickPhrase('', '밥 먹으면서', group)).toBe('밥 먹으면서');
    expect(pickPhrase('밥 먹으면서 기쁠 때 30분 이내', '자기 전에', group)).toBe('기쁠 때 30분 이내 자기 전에');
    expect(pickPhrase('밥 먹으면서', '밥 먹으면서', group)).toBe('');
    expect(pickPhrase('밥 먹으면서 기쁠 때', '밥 먹으면서', group)).toBe('기쁠 때');
  });

  it('입력에 그대로 있을 때만 선택으로 본다', () => {
    expect(hasPhrase('밥 먹으면서 볼 거', '밥 먹으면서')).toBe(true);
    expect(hasPhrase('밥 먹으면', '밥 먹으면서')).toBe(false);
  });
});

describe('deriveConditions', () => {
  it('입력에 남은 분류만 조건으로 보낸다', () => {
    expect(deriveConditions('밥 먹으면서 우울할 때 30분 이내 이미 본 영화 제외', catalogs)).toEqual({
      situationIds: ['situation-meal'],
      moodIds: ['mood-down'],
      maxRuntimeMinutes: 30,
      excludeWatched: true,
    });
  });

  it('1시간 이상은 최소 러닝타임이다', () => {
    expect(deriveConditions('1시간 이상', catalogs)).toEqual({ minRuntimeMinutes: 60 });
  });

  it('조건이 없으면 undefined로 키 자체를 보내지 않는다', () => {
    expect(deriveConditions('퇴근하고 볼 거', catalogs)).toBeUndefined();
  });

  it('선택지를 못 불러왔어도 고정 조건은 만든다', () => {
    expect(deriveConditions('30분 이내', undefined)).toEqual({ maxRuntimeMinutes: 30 });
  });
});
