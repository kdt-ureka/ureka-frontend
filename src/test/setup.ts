import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { clearActivity } from '@/app/activity';

afterEach(() => {
  cleanup();
  // 보러 가기·별점·찜 기록은 모듈에 남으므로 테스트마다 비운다
  clearActivity();
});
