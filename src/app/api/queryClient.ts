import { QueryClient } from '@tanstack/react-query';
import { ApiError, classifyApiError } from './ApiError';

const MAX_RETRIES = 2;

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) => failureCount < MAX_RETRIES && error instanceof ApiError && classifyApiError(error) === 'retryable',
      },
      // 쓰기는 중복 차감 위험이 있어 자동 재시도하지 않는다
      mutations: { retry: false },
    },
  });
}
