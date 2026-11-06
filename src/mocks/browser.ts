import { setupWorker } from 'msw/browser';
import { adminHandlers } from './adminHandlers';
import { appHandlers } from './appHandlers';

export const worker = setupWorker(...adminHandlers, ...appHandlers);
