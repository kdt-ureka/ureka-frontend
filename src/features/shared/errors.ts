import { ApiError, classifyApiError } from '@/app/api/ApiError';

export function paidCallErrorMessage(code?: string) {
  switch (code) {
    case 'CHAT_PAID_CALLS_PAUSED':
      return 'AI 기능을 일시 중단했어요. 잠시 후 다시 시도해 주세요.';
    case 'CHAT_PAID_CALL_STORE_UNAVAILABLE':
      return '지금은 AI 요청을 처리할 수 없어요. 잠시 후 다시 시도해 주세요.';
  }
}

// 화면 문구는 서버 message가 아니라 error.code와 분류로 정한다
const CODE_MESSAGES: Record<string, string> = {
  AUTH_INVALID_CREDENTIALS: '아이디(또는 이메일)나 비밀번호가 맞지 않아요.',
  AUTH_DUPLICATED_VALUE: '이미 사용 중인 값이에요.',
  USER_NICKNAME_DUPLICATED: '이미 사용 중인 닉네임이에요.',
  AUTH_EMAIL_NOT_VERIFIED: '이메일 인증을 완료해 주세요.',
  AUTH_TERM_VERSION_CHANGED: '약관이 변경되었어요. 약관을 다시 확인해 주세요.',
  PERSONA_CUSTOM_EXISTS: '이미 만든 페르소나가 있어요.',
  CHAT_DAILY_LIMIT_EXCEEDED: '오늘 질문 횟수를 모두 사용했어요. 내일 다시 이용할 수 있어요.',
  CHAT_GUEST_DAILY_LIMIT_EXCEEDED: '오늘 비회원 전체 추천 한도에 도달했어요. 내일 다시 이용할 수 있어요.',
  CHAT_REQUEST_IN_PROGRESS: '이전 질문에 답하는 중이에요. 잠시 후 다시 시도해 주세요.',
  COMMON_IDEMPOTENCY_CONFLICT: '요청 내용이 달라요. 다시 시도해 주세요.',
  COMMON_NOT_FOUND: '찾을 수 없어요.',
  CONTENT_RATING_NOT_ELIGIBLE: '추천받아 보러 간 기록이 없는 작품이에요.',
  COMMON_SERVICE_UNAVAILABLE: '지금은 서비스를 이용할 수 없어요. 잠시 후 다시 시도해 주세요.',
};

const KIND_MESSAGES = {
  auth: '로그인이 필요해요.',
  forbidden: '이용 권한이 없어요.',
  'not-found': '찾을 수 없어요.',
  validation: '입력한 내용을 확인해 주세요.',
  conflict: '요청을 처리할 수 없는 상태예요.',
  quota: CODE_MESSAGES.CHAT_DAILY_LIMIT_EXCEEDED,
  retryable: '잠시 문제가 생겼어요. 다시 시도해 주세요.',
  unknown: '잠시 문제가 생겼어요. 다시 시도해 주세요.',
};

export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return KIND_MESSAGES.unknown;
  return paidCallErrorMessage(error.code) ?? CODE_MESSAGES[error.code] ?? KIND_MESSAGES[classifyApiError(error)];
}

export function isNotFound(error: unknown) {
  return error instanceof ApiError && classifyApiError(error) === 'not-found';
}
