import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from '@/app/api/client';
import { endpoints, type ContentDetail, type ContentSummary } from '@/app/api/contract';

export const contentQuery = (contentId: string) =>
  queryOptions({
    queryKey: ['content', contentId],
    queryFn: async ({ signal }) => (await apiRequest<{ content: ContentDetail }>(endpoints.content(contentId), { signal })).content,
  });

/** API-CONTENT-011 · 비슷한 작품. 부가 구역이라 실패해도 다시 시도하지 않는다 */
export const similarContentsQuery = (contentId: string) =>
  queryOptions({
    queryKey: ['content', contentId, 'similar'],
    queryFn: async ({ signal }) => (await apiRequest<{ items: ContentSummary[] }>(endpoints.similarContents(contentId), { signal })).items,
    retry: false,
  });
