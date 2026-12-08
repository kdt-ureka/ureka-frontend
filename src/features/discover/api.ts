import { queryOptions } from '@tanstack/react-query';
import { apiRequest } from '@/app/api/client';
import { endpoints, type ContentDetail, type Page, type SearchHit } from '@/app/api/contract';
import type { EditorialWork } from './editorial';

const normalizeTitle = (title: string) => title.normalize('NFKC').replace(/\s+/g, '').toLowerCase();

export const editorialWorkQuery = ({ title, year }: Pick<EditorialWork, 'title' | 'year'>) =>
  queryOptions({
    queryKey: ['editorial-work', title, year],
    staleTime: 10 * 60 * 1000,
    retry: false,
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({ q: title, type: 'content' });
      const response = await apiRequest<Page<SearchHit>>(`${endpoints.search}?${params}`, { signal });
      const ids = new Set(
        response.items.flatMap((hit) => (hit.type === 'CONTENT' && normalizeTitle(hit.title) === normalizeTitle(title) ? [hit.id] : [])),
      );
      const details = await Promise.all(
        [...ids].map((contentId) =>
          apiRequest<{ content: ContentDetail }>(endpoints.content(contentId), { signal }).then((response) => response.content),
        ),
      );
      const candidates = details.filter((work): work is ContentDetail => Boolean(work && work.releaseYear === year));
      return candidates.length === 1 ? candidates[0] : null;
    },
  });
