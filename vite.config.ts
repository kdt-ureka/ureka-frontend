import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { readdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { createDevProxy } from './src/app/api/devProxy';

/** 시연 화면에서만 쓰는 이미지. 꺼진 빌드에서는 지운다 */
// 평가·마이페이지 시연 포스터(figma/home/poster-*, figma/content/poster-*)는 운영 빌드에서도 쓰므로 남긴다(#89, #92)
const PREVIEW_ASSETS = [/^figma\/evaluation\//, /^figma\/content\/thumb-/];

/** public은 그대로 복사되므로 빌드 뒤에 개발용 파일을 지운다. 값은 .env도 읽는 config.env로 판단한다 */
function dropDevAssets(): Plugin {
  let outDir = 'dist';
  let keepPreview = false;
  return {
    name: 'drop-dev-assets',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
      keepPreview = config.env.VITE_ENABLE_PREVIEW_FEATURES === 'true';
    },
    closeBundle() {
      // 가짜 API 워커는 빌드에 절대 넣지 않는다
      rmSync(resolve(outDir, 'mockServiceWorker.js'), { force: true });
      if (keepPreview) return;
      const assets = resolve(outDir, 'assets');
      for (const entry of readdirSync(assets, { recursive: true, encoding: 'utf8' })) {
        if (PREVIEW_ASSETS.some((pattern) => pattern.test(entry.replaceAll('\\', '/'))))
          rmSync(resolve(assets, entry), { force: true, recursive: true });
      }
    },
  };
}

export default defineConfig(({ command, mode }) => ({
  // 값이 빌드 시점에 고정돼야 꺼진 빌드에서 시연 화면의 코드와 데이터가 빠진다
  define: {
    __PREVIEW_FEATURES__: command === 'serve' || loadEnv(mode, process.cwd(), 'VITE_').VITE_ENABLE_PREVIEW_FEATURES === 'true',
    __ADMIN_FEATURES__: command === 'serve' || loadEnv(mode, process.cwd(), 'VITE_').VITE_ENABLE_ADMIN === 'true',
  },
  plugins: [react(), dropDevAssets()],
  server: { proxy: createDevProxy(loadEnv(mode, process.cwd(), 'VITE_')) },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    globals: true,
    env: { VITE_API_BASE_URL: 'http://localhost' },
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
}));
