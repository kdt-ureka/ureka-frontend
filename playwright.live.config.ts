import { defineConfig } from '@playwright/test';

// 실제 백엔드에 붙여 보는 설정. ../ureka-local 서비스가 떠 있어야 한다.
const PORT = 5197;

export default defineConfig({
  testDir: './e2e-live',
  workers: 1,
  reporter: 'list',
  retries: 0,
  timeout: 90_000,
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  webServer: {
    command: `pnpm exec vite --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
