export interface ApiErrorDetail {
  field: string;
  reason: string;
}

interface ApiErrorInit {
  status: number;
  code: string;
  message: string;
  details?: ApiErrorDetail[];
  requestId?: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ApiErrorDetail[];
  readonly requestId?: string;

  constructor({ status, code, message, details = [], requestId }: ApiErrorInit) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

const BOT_CHECK_CODES: ReadonlySet<string> = new Set(['AUTH_BOT_CHECK_FAILED', 'BOT_CHECK_UNAVAILABLE', 'BOT_CHECK_CANCELLED']);

/** 봇 확인 오류. 길목(ensureGuestToken)이 이미 한 번 다시 시도했으므로 화면이 자동으로 또 시도하지 않는다 */
export const isBotCheckError = (error: ApiError) => BOT_CHECK_CODES.has(error.code);

export type ApiErrorKind = 'auth' | 'forbidden' | 'not-found' | 'validation' | 'conflict' | 'quota' | 'retryable' | 'unknown';

/** 화면이 오류를 어떻게 다룰지 정한다. message 문구로 분기하지 않기 위한 함수다 */
export function classifyApiError(error: ApiError): ApiErrorKind {
  if (error.code === 'CHAT_DAILY_LIMIT_EXCEEDED') return 'quota';
  // 갱신을 자동 반복하면 서버가 토큰 계열 전체를 폐기할 수 있어 재시도 대상에서 뺀다
  if (error.code === 'SESSION_REFRESH_FAILED') return 'unknown';
  if (error.code === 'RATE_LIMITED' || error.code === 'NETWORK_ERROR') return 'retryable';
  // 봇 확인은 다시 시도하면 새 토큰으로 통과할 수 있다. 입력칸 오류(validation)가 아니다
  if (isBotCheckError(error)) return 'retryable';
  if (error.status === 401) return 'auth';
  if (error.status === 403) return 'forbidden';
  if (error.status === 404) return 'not-found';
  if (error.status === 409) return 'conflict';
  if (error.status === 400) return 'validation';
  if ([502, 503, 504].includes(error.status)) return 'retryable';
  return 'unknown';
}

export function findDetail(error: ApiError, field: string): string | undefined {
  return error.details.find((detail) => detail.field === field)?.reason;
}

export function invalidResponse(status: number) {
  return new ApiError({ status, code: 'INVALID_RESPONSE', message: '서버 응답을 해석하지 못했어요.' });
}

/** 공통 응답 봉투를 벗긴다. 실패와 깨진 응답은 모두 ApiError로 던진다 */
export async function readEnvelope<T>(response: Response, signal?: AbortSignal | null): Promise<T> {
  if (response.status === 204) return undefined as T;
  let body: { data?: T; error?: { code: string; message: string; details?: ApiErrorDetail[] }; meta?: { requestId?: string } };
  try {
    body = await response.json();
  } catch (error) {
    if (signal?.aborted) throw error;
    throw invalidResponse(response.status);
  }
  if (!response.ok) {
    if (!body?.error?.code) throw invalidResponse(response.status);
    throw new ApiError({ status: response.status, ...body.error, requestId: body.meta?.requestId });
  }
  if (body?.data === undefined) throw invalidResponse(response.status);
  return body.data;
}
