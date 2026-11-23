import { QueryClient } from '@tanstack/react-query';
import { ApiError, classifyApiError, isBotCheckError } from './ApiError';

const MAX_RETRIES = 2;

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // 봇 확인 오류는 자동 재시도하지 않는다. 재시도마다 위젯이 다시 돌고 서버에 거절 요청이 쌓인다. 안내와 다시 시도 버튼은 그대로다
        retry: (failureCount, error) =>
          failureCount < MAX_RETRIES && error instanceof ApiError && classifyApiError(error) === 'retryable' && !isBotCheckError(error),
      },
      // 쓰기는 중복 차감 위험이 있어 자동 재시도하지 않는다
      mutations: { retry: false },
    },
  });
}
