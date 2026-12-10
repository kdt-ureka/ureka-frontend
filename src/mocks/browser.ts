import { http } from 'msw';
import { setupWorker } from 'msw/browser';
import { endpoints } from '@/app/api/contract';
import { adminHandlers } from './adminHandlers';
import { appHandlers } from './appHandlers';
import { contents } from './data';
import { apiUrl, ok } from './handlers';

const relatedPreview = http.get(apiUrl(endpoints.similarContents('content-1')), () =>
  ok({
    items: contents.slice(1, 4).map((content, index) => ({
      ...content,
      posterUrl: `/assets/figma/content/thumb-related-${index + 1}.webp`,
    })),
  }),
);

export const worker = setupWorker(relatedPreview, ...adminHandlers, ...appHandlers);
