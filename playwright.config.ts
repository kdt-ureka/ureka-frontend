import { defineConfig } from '@playwright/test';

// 가짜 API(MSW)로 화면 흐름만 확인하는 설정. 백엔드 없이 돈다.
const PORT = 5199;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: 'list',
  retries: 0,
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  webServer: {
    command: `VITE_ENABLE_MSW=true pnpm exec vite --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
