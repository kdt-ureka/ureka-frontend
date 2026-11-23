import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { createQueryClient } from './app/api/queryClient';
import { BotCheckHost } from './app/BotCheckHost';
import { appRoutes } from './app/routes';
import { startSessionRestore, syncQueriesWithSession } from './app/sessionBootstrap';
import './styles/index.css';

const queryClient = createQueryClient();
const router = createBrowserRouter(appRoutes);

async function start() {
  // 가짜 API(MSW)는 Playwright `pnpm e2e`가 띄우는 개발 서버에서만 켠다. 평소 `pnpm dev`는 실제 백엔드에 붙는다.
  // 조건을 이 자리에 직접 써야 운영 빌드에서 번들째 빠진다
  if (import.meta.env.VITE_ENABLE_MSW === 'true') {
    const { worker } = await import('./mocks/browser');
    await worker.start({ onUnhandledFrame: 'bypass' });
  }
  syncQueriesWithSession(queryClient);
  void startSessionRestore();
  createRoot(document.getElementById('root') as HTMLElement).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        {/* 비회원 토큰 발급 전 사람 확인 창. 모든 경로를 덮도록 라우터 옆에 둔다 */}
        <BotCheckHost />
      </QueryClientProvider>
    </StrictMode>,
  );
}

void start();
