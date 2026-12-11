import { z } from 'zod';

// ureka Validation 기준 문서 v0.0.1의 입력 규칙. 서버 검증이 최종 판단이고 여기는 입력 안내용이다.

/** 글자 수는 코드 포인트로 센다. length는 이모지를 2로 세기 때문에 쓰지 않는다 */
export const countChars = (value: string) => [...value].length;

const PASSWORD = /^(?:(?=.*[A-Za-z])(?=.*[0-9])|(?=.*[A-Za-z])(?=.*[!-/:-@[-`{-~])|(?=.*[0-9])(?=.*[!-/:-@[-`{-~]))[\x21-\x7E]{10,64}$/;
const NICKNAME = /^[A-Za-z0-9가-힣]{2,10}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE = /^[0-9]{6}$/;
const USERNAME = /^[a-z0-9]{4,20}$/;
const NEWLINE = /[\r\n]/;

const nfc = (value: string) => value.normalize('NFC');
const nfcTrim = (value: string) => value.normalize('NFC').trim();

function isUnique(values: unknown[]) {
  return new Set(values).size === values.length;
}

const uniqueIds = (message: string) => z.array(z.string()).refine(isUnique, message);

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .refine((value) => countChars(value) <= 254, '이메일은 254자 이하로 입력해 주세요.')
  .refine((value) => EMAIL.test(value), '이메일 형식을 확인해 주세요.');

export const passwordSchema = z
  .string()
  .regex(PASSWORD, '비밀번호는 10~64자, 영문·숫자·특수문자 중 2종류 이상으로 공백 없이 입력해 주세요.');

export const NICKNAME_MAX = 10;
export const NICKNAME_MESSAGE = '닉네임은 공백과 특수문자 없이 2~10자의 영문·숫자·한글로 입력해 주세요.';
export const nicknameSchema = z
  .string()
  .transform(nfc)
  .refine((value) => NICKNAME.test(value), NICKNAME_MESSAGE);

export const usernameSchema = z.string().regex(USERNAME, '아이디는 영문 소문자와 숫자 4~20자로 입력해 주세요.');

export const codeSchema = z.string().regex(CODE, '인증 코드는 숫자 6자리로 입력해 주세요.');

export const loginSchema = z.object({
  loginId: z.string().trim().min(1, '아이디를 입력해 주세요.'),
  password: z.string().min(1, '비밀번호를 입력해 주세요.'),
});

export const chatTextSchema = z
  .string()
  .transform(nfcTrim)
  .refine((value) => countChars(value) >= 1, '메시지를 입력해 주세요.')
  .refine((value) => countChars(value) <= 2000, '메시지는 2,000자 이하로 입력해 주세요.');

export const personaNameSchema = z
  .string()
  .transform(nfcTrim)
  .refine((value) => countChars(value) >= 1, '이름을 입력해 주세요.')
  .refine((value) => countChars(value) <= 20, '이름은 20자 이하로 입력해 주세요.')
  .refine((value) => !NEWLINE.test(value), '이름에는 줄바꿈을 쓸 수 없어요.');

export const preferenceGenreIdsSchema = uniqueIds('같은 장르를 두 번 고를 수 없어요.').refine(
  (ids) => ids.length >= 3,
  '장르를 3개 이상 골라 주세요.',
);

export const systemGenreIdsSchema = uniqueIds('같은 장르를 두 번 고를 수 없어요.').refine(
  (ids) => ids.length >= 3,
  '장르를 3개 이상 골라 주세요.',
);

export const ottProviderIdsSchema = uniqueIds('같은 OTT를 두 번 고를 수 없어요.');

export const searchQuerySchema = z
  .string()
  .transform(nfcTrim)
  .refine((value) => countChars(value) >= 1, '검색어를 입력해 주세요.')
  .refine((value) => countChars(value) <= 100, '검색어는 100자 이하로 입력해 주세요.')
  .refine((value) => !NEWLINE.test(value), '검색어에는 줄바꿈을 쓸 수 없어요.');

const runtimeMinutes = z.number().int().min(0).max(600);

export const conditionsSchema = z
  .object({
    situationIds: uniqueIds('중복된 값이 있어요.').optional(),
    moodIds: uniqueIds('중복된 값이 있어요.').optional(),
    minRuntimeMinutes: runtimeMinutes.optional(),
    maxRuntimeMinutes: runtimeMinutes.optional(),
    excludeWatched: z.boolean().optional(),
  })
  .refine(
    ({ minRuntimeMinutes, maxRuntimeMinutes }) =>
      minRuntimeMinutes === undefined || maxRuntimeMinutes === undefined || minRuntimeMinutes <= maxRuntimeMinutes,
    '최소 러닝타임은 최대 러닝타임보다 클 수 없어요.',
  );

export const limitSchema = z.number().int().min(1).max(100);

interface TermRule {
  termId: string;
  required: boolean;
}

export function agreementsSchema(terms: TermRule[]) {
  return z
    .array(z.object({ termId: z.string(), agreed: z.boolean() }))
    .refine((items) => isUnique(items.map((item) => item.termId)), '약관이 중복되었어요.')
    .refine(
      (items) => terms.filter((term) => term.required).every((term) => items.some((item) => item.termId === term.termId && item.agreed)),
      '필수 약관에 동의해 주세요.',
    );
}
