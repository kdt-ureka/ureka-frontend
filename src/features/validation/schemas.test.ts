import { describe, expect, it } from 'vitest';
import {
  agreementsSchema,
  chatTextSchema,
  codeSchema,
  conditionsSchema,
  emailSchema,
  limitSchema,
  loginSchema,
  nicknameSchema,
  ottProviderIdsSchema,
  passwordSchema,
  personaNameSchema,
  preferenceGenreIdsSchema,
  searchQuerySchema,
  systemGenreIdsSchema,
  usernameSchema,
} from './schemas';

const passes = (schema: { safeParse: (value: unknown) => { success: boolean } }, value: unknown) => schema.safeParse(value).success;

describe('password', () => {
  it.each([
    ['10자 2종류', 'abcde12345'],
    ['영문과 특수문자 2종류', 'abcdefghi!'],
    ['숫자와 특수문자 2종류', '123456789!'],
    ['64자 3종류', `${'a'.repeat(31)}${'1'.repeat(31)}!!`],
  ])('통과: %s', (_, value) => expect(passes(passwordSchema, value)).toBe(true));

  it.each([
    ['9자', 'abcde1234'],
    ['65자', `${'a'.repeat(32)}${'1'.repeat(32)}!`],
    ['숫자만', '1234567890'],
    ['영문만', 'abcdefghij'],
    ['공백 포함', 'abcde 12345'],
    ['앞 공백', ' abcde12345'],
    ['한글 포함', 'abcde12345가'],
    ['제어문자', 'abcde12345\t'],
  ])('실패: %s', (_, value) => expect(passes(passwordSchema, value)).toBe(false));

  it('값을 변환하지 않는다', () => expect(passwordSchema.parse('abcde12345')).toBe('abcde12345'));
});

describe('email', () => {
  it('앞뒤 공백을 지우고 소문자로 바꾼다', () => expect(emailSchema.parse('  User@Example.COM ')).toBe('user@example.com'));
  it('254자는 통과한다', () => expect(passes(emailSchema, `${'a'.repeat(242)}@example.com`)).toBe(true));
  it('255자는 실패한다', () => expect(passes(emailSchema, `${'a'.repeat(243)}@example.com`)).toBe(false));
  it.each(['userexample.com', 'user@example', 'us er@example.com', ''])('형식 실패: %s', (value) =>
    expect(passes(emailSchema, value)).toBe(false),
  );
});

describe('nickname', () => {
  it.each(['가나', '가나다라마바사아자차', 'ab', 'Ab12가나'])('통과: %s', (value) => expect(passes(nicknameSchema, value)).toBe(true));
  it.each(['가', '가나다라마바사아자차카', '가 나', ' 가나', '가나 ', '가나!', '😀😀'])('실패: "%s"', (value) =>
    expect(passes(nicknameSchema, value)).toBe(false),
  );
  it('NFC로 정규화해 글자 수를 센다', () => expect(nicknameSchema.parse('가나'.normalize('NFD'))).toBe('가나'));
});

describe('username 임시 규칙', () => {
  it.each(['abcd', 'a1b2', 'a'.repeat(20)])('통과: %s', (value) => expect(passes(usernameSchema, value)).toBe(true));
  it.each(['abc', 'a'.repeat(21), 'Abcd', 'ab_cd', '가나다라'])('실패: %s', (value) => expect(passes(usernameSchema, value)).toBe(false));
});

describe('code', () => {
  it('숫자 6자리는 통과한다', () => expect(passes(codeSchema, '012345')).toBe(true));
  it.each(['12345', '1234567', '12345a', ' 12345'])('실패: "%s"', (value) => expect(passes(codeSchema, value)).toBe(false));
});

describe('login', () => {
  it('아이디와 이메일을 모두 받고 loginId만 다듬는다', () => {
    expect(loginSchema.parse({ loginId: ' ureka ', password: ' pw ' })).toEqual({ loginId: 'ureka', password: ' pw ' });
    expect(passes(loginSchema, { loginId: 'a@b.co', password: 'x' })).toBe(true);
  });
  it.each([
    ['빈 값', '', 'x'],
    ['공백만', '   ', 'x'],
    ['비밀번호 빈 값', 'ureka', ''],
  ])('실패: %s', (_, loginId, password) => expect(passes(loginSchema, { loginId, password })).toBe(false));
});

describe('genreIds', () => {
  it('취향은 3개부터 통과한다', () => expect(passes(preferenceGenreIdsSchema, ['a', 'b', 'c'])).toBe(true));
  it('취향 2개는 실패한다', () => expect(passes(preferenceGenreIdsSchema, ['a', 'b'])).toBe(false));
  it('취향 중복은 실패한다', () => expect(passes(preferenceGenreIdsSchema, ['a', 'b', 'b'])).toBe(false));
  it('시스템 추천은 서로 다른 장르 3개부터 통과한다', () => expect(passes(systemGenreIdsSchema, ['a', 'b', 'c'])).toBe(true));
  it.each([{ ids: [] }, { ids: ['a'] }, { ids: ['a', 'b'] }])('시스템 추천은 장르 0~2개를 거부한다: $ids', ({ ids }) =>
    expect(passes(systemGenreIdsSchema, ids)).toBe(false),
  );
  it('시스템 추천은 중복을 포함한 3개도 거부한다', () => expect(passes(systemGenreIdsSchema, ['a', 'b', 'b'])).toBe(false));
});

describe('ottProviderIds', () => {
  it('0개를 허용한다', () => expect(passes(ottProviderIdsSchema, [])).toBe(true));
  it('중복은 실패한다', () => expect(passes(ottProviderIdsSchema, ['a', 'a'])).toBe(false));
});

describe('chat text', () => {
  it('NFC로 바꾸고 앞뒤 공백을 지운다', () => expect(chatTextSchema.parse(`  ${'가'.normalize('NFD')}\n나 `)).toBe('가\n나'));
  it('1자와 2,000자는 통과한다', () => {
    expect(passes(chatTextSchema, 'a')).toBe(true);
    expect(passes(chatTextSchema, 'a'.repeat(2000))).toBe(true);
  });
  it('이모지는 코드 포인트로 센다', () => expect(passes(chatTextSchema, '😀'.repeat(2000))).toBe(true));
  it.each([
    ['공백만', ' \n '],
    ['2,001자', 'a'.repeat(2001)],
    ['이모지 2,001자', '😀'.repeat(2001)],
  ])('실패: %s', (_, value) => expect(passes(chatTextSchema, value)).toBe(false));
});

describe('persona name', () => {
  it('앞뒤 공백을 지운다', () => expect(personaNameSchema.parse(' 렉캉이 ')).toBe('렉캉이'));
  it('1자와 20자는 통과한다', () => {
    expect(passes(personaNameSchema, '가')).toBe(true);
    expect(passes(personaNameSchema, '가'.repeat(20))).toBe(true);
  });
  it.each([
    ['공백만', '   '],
    ['21자', '가'.repeat(21)],
    ['줄바꿈', '가\n나'],
    ['캐리지 리턴', '가\r나'],
  ])('실패: %s', (_, value) => expect(passes(personaNameSchema, value)).toBe(false));
});

describe('search q', () => {
  it('앞뒤 공백을 지운다', () => expect(searchQuerySchema.parse(' 기생충 ')).toBe('기생충'));
  it('1자와 100자는 통과한다', () => {
    expect(passes(searchQuerySchema, 'a')).toBe(true);
    expect(passes(searchQuerySchema, '😀'.repeat(100))).toBe(true);
  });
  it.each([
    ['공백만', '   '],
    ['101자', 'a'.repeat(101)],
    ['줄바꿈', 'a\nb'],
  ])('실패: %s', (_, value) => expect(passes(searchQuerySchema, value)).toBe(false));
});

describe('conditions 러닝타임', () => {
  it.each([
    [{ minRuntimeMinutes: 0 }],
    [{ maxRuntimeMinutes: 600 }],
    [{ minRuntimeMinutes: 60, maxRuntimeMinutes: 60 }],
    [{ excludeWatched: true, situationIds: ['a'], moodIds: [] }],
  ])('통과: %j', (value) => expect(passes(conditionsSchema, value)).toBe(true));
  it.each([
    [{ minRuntimeMinutes: -1 }],
    [{ maxRuntimeMinutes: 601 }],
    [{ minRuntimeMinutes: 61, maxRuntimeMinutes: 60 }],
    [{ minRuntimeMinutes: 1.5 }],
    [{ situationIds: ['a', 'a'] }],
  ])('실패: %j', (value) => expect(passes(conditionsSchema, value)).toBe(false));
});

describe('limit', () => {
  it.each([1, 100])('통과: %s', (value) => expect(passes(limitSchema, value)).toBe(true));
  it.each([0, 101, '20'])('실패: %s', (value) => expect(passes(limitSchema, value)).toBe(false));
});

describe('agreements', () => {
  const terms = [
    { termId: 't1', version: '1', required: true },
    { termId: 't2', version: '1', required: false },
  ];
  const agreed = (termId: string, value = true) => ({ termId, version: '1', agreed: value });

  it('필수 약관에 모두 동의하면 통과한다', () => expect(passes(agreementsSchema(terms), [agreed('t1'), agreed('t2', false)])).toBe(true));
  it('필수 약관에 동의하지 않으면 실패한다', () =>
    expect(passes(agreementsSchema(terms), [agreed('t1', false), agreed('t2')])).toBe(false));
  it('필수 약관이 빠지면 실패한다', () => expect(passes(agreementsSchema(terms), [agreed('t2')])).toBe(false));
  it('termId가 중복되면 실패한다', () => expect(passes(agreementsSchema(terms), [agreed('t1'), agreed('t1')])).toBe(false));
});
