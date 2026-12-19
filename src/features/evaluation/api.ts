import { queryOptions } from '@tanstack/react-query';
import { invalidResponse } from '@/app/api/ApiError';
import { apiRequest } from '@/app/api/client';
import {
  endpoints,
  type MyRating,
  type MyRatingsPage,
  type Page,
  type RatingEligibleContent,
  type RatingSort,
  type SaveRatingBody,
} from '@/app/api/contract';

export function ratingEligibleQuery(session: number) {
  return queryOptions({
    queryKey: ['rating-eligible-contents', session],
    queryFn: async ({ signal }) => {
      const items = new Map<string, RatingEligibleContent>();
      const requested = new Set<string>();
      let cursor: string | null = null;
      do {
        const path =
          cursor === null ? endpoints.ratingEligibleContents : `${endpoints.ratingEligibleContents}?${new URLSearchParams({ cursor })}`;
        const batch: Page<RatingEligibleContent> = await apiRequest(path, { signal });
        for (const item of batch.items) items.set(item.contentId, item);
        cursor = batch.nextCursor;
        if (cursor !== null) {
          if (requested.has(cursor)) throw invalidResponse(200);
          requested.add(cursor);
        }
      } while (cursor !== null);
      return [...items.values()];
    },
  });
}

export const myRatingsKey = (session: number) => ['my-ratings', session] as const;

export function myRatingsQuery(session: number, sort: RatingSort, page: number) {
  return queryOptions({
    queryKey: [...myRatingsKey(session), sort, page],
    queryFn: ({ signal }) =>
      apiRequest<MyRatingsPage>(`${endpoints.ratings}?${new URLSearchParams({ sort, page: String(page) })}`, { signal }),
  });
}

export function saveRating(contentId: string, body: SaveRatingBody) {
  return apiRequest<MyRating>(endpoints.myRating(contentId), { method: 'PUT', body });
}
