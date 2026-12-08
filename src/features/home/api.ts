import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from '@/app/api/client';
import { endpoints, type ContentDetail, type Page, type SearchHit, type TopContent } from '@/app/api/contract';

/** API-CONTENT-010 · 인기 TOP 10. 부가 구역이라 실패해도 다시 시도하지 않는다 */
export const topContentsQuery = queryOptions({
  queryKey: ['top-contents'],
  queryFn: async ({ signal }) => (await apiRequest<{ items: TopContent[] }>(endpoints.topContents, { signal })).items,
  retry: false,
});

const normalizeTitle = (value: string) => value.normalize('NFKC').replace(/\s+/g, '').toLowerCase();

export const featuredWorkQuery = (title: string) =>
  queryOptions({
    queryKey: ['home-featured-work', title],
    staleTime: 10 * 60 * 1000,
    retry: false,
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({ q: title, type: 'content' });
      const results = await apiRequest<Page<SearchHit>>(`${endpoints.search}?${params}`, { signal });
      const matchingIds = new Set(
        results.items.flatMap((item) => (item.type === 'CONTENT' && normalizeTitle(item.title) === normalizeTitle(title) ? [item.id] : [])),
      );
      if (matchingIds.size !== 1) return null;

      const [contentId] = matchingIds;
      const { content } = await apiRequest<{ content: ContentDetail }>(endpoints.content(contentId), { signal });
      return [content.title, content.originalTitle].some((name) => name && normalizeTitle(name) === normalizeTitle(title)) ? content : null;
    },
  });
