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

const matchesTitle = (content: ContentDetail, title: string) =>
  [content.title, content.originalTitle].some((name) => name && normalizeTitle(name) === normalizeTitle(title));

/**
 * 홈 컬렉션 작품을 제목으로 찾는다. 같은 제목이 하나면 그 작품을 쓴다.
 * 같은 제목이 여럿이면 PD가 정한 공개 연도(releaseYear)가 맞는 작품이 하나일 때만 쓴다.
 */
export const featuredWorkQuery = (title: string, releaseYear?: number) =>
  queryOptions({
    queryKey: ['home-featured-work', title, releaseYear ?? null],
    staleTime: 10 * 60 * 1000,
    retry: false,
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({ q: title, type: 'content' });
      const results = await apiRequest<Page<SearchHit>>(`${endpoints.search}?${params}`, { signal });
      const matchingIds = [
        ...new Set(
          results.items.flatMap((item) =>
            item.type === 'CONTENT' && normalizeTitle(item.title) === normalizeTitle(title) ? [item.id] : [],
          ),
        ),
      ];
      if (matchingIds.length === 0 || (matchingIds.length > 1 && releaseYear === undefined)) return null;

      const details = await Promise.all(
        matchingIds.map(
          async (contentId) => (await apiRequest<{ content: ContentDetail }>(endpoints.content(contentId), { signal })).content,
        ),
      );
      const candidates = details.filter(
        (content) => matchesTitle(content, title) && (releaseYear === undefined || content.releaseYear === releaseYear),
      );
      return candidates.length === 1 ? candidates[0] : null;
    },
  });
