import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from '@/app/api/client';
import { endpoints, type TopContent } from '@/app/api/contract';

/** API-CONTENT-010 · 인기 TOP 10. 부가 구역이라 실패해도 다시 시도하지 않는다 */
export const topContentsQuery = queryOptions({
  queryKey: ['top-contents'],
  queryFn: async ({ signal }) => (await apiRequest<{ items: TopContent[] }>(endpoints.topContents, { signal })).items,
  retry: false,
});
