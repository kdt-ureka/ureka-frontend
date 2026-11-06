import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { apiRequest } from '@/app/api/client';
import { endpoints, type ContentSummary, type Page, type PopularSearch, type RecentSearch, type SearchHit } from '@/app/api/contract';

export const recentSearchesQuery = queryOptions({
  queryKey: ['recent-searches'],
  queryFn: async ({ signal }) => (await apiRequest<{ items: RecentSearch[] }>(endpoints.recentSearches, { signal })).items,
});

export const saveRecentSearch = (query: string) =>
  apiRequest<{ items: RecentSearch[] }>(endpoints.recentSearches, { method: 'POST', body: { query } });

export const deleteRecentSearch = (id: string) => apiRequest<void>(endpoints.recentSearch(id), { method: 'DELETE' });

export const clearRecentSearches = () => apiRequest<void>(endpoints.recentSearches, { method: 'DELETE' });

export const popularSearchesQuery = queryOptions({
  queryKey: ['popular-searches'],
  queryFn: ({ signal }) => apiRequest<{ items: PopularSearch[]; updatedAt: string }>(endpoints.popularSearches, { signal }),
  retry: false,
});

export type SearchType = 'all' | 'content' | 'actor' | 'director';

export const personContentsQuery = (personId: string) =>
  infiniteQueryOptions({
    queryKey: ['person-contents', personId],
    initialPageParam: null as string | null,
    getNextPageParam: (page: Page<ContentSummary>) => page.nextCursor,
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams(pageParam ? { cursor: pageParam } : {});
      return apiRequest<Page<ContentSummary>>(`${endpoints.personContents(personId)}?${query}`, { signal });
    },
  });

export const searchQuery = (q: string, type: SearchType = 'all') =>
  infiniteQueryOptions({
    queryKey: ['search', q, type],
    initialPageParam: null as string | null,
    getNextPageParam: (page: Page<SearchHit>) => page.nextCursor,
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams({ q, type, ...(pageParam ? { cursor: pageParam } : {}) });
      return apiRequest<Page<SearchHit>>(`${endpoints.search}?${query}`, { signal });
    },
  });
