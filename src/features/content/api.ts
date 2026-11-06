import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from '@/app/api/client';
import { endpoints, type ContentDetail } from '@/app/api/contract';

export const contentQuery = (contentId: string) =>
  queryOptions({
    queryKey: ['content', contentId],
    queryFn: async ({ signal }) => (await apiRequest<{ content: ContentDetail }>(endpoints.content(contentId), { signal })).content,
  });
