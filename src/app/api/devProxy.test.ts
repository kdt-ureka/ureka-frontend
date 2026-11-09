import { describe, expect, it } from 'vitest';
import { apiTarget, createDevProxy } from './devProxy';

describe('development API proxy', () => {
  it('uses the local service ports by default', () => {
    expect(apiTarget('/api/auth/v1/login', {})).toBe(8081);
    expect(apiTarget('/api/chat/v1/conversations', {})).toBe(8082);
    expect(apiTarget('/api/content/v1/contents', {})).toBe(8083);
    expect(apiTarget('/api/admin/v1/notices', {})).toBe(8084);
  });

  it('uses Vite-loaded .env values for proxy targets', () => {
    const env = { VITE_PROXY_AUTH_PORT: '18081', VITE_PROXY_CHAT_PORT: '18082' };
    expect(createDevProxy(env)['^/api/auth/'].target).toBe('http://localhost:18081');
    expect(createDevProxy(env)['^/api/chat/'].target).toBe('http://localhost:18082');
    expect(apiTarget('/api/auth/v1/login', env)).toBe(18081);
  });

  it('falls back for invalid ports and does not match unknown services', () => {
    expect(apiTarget('/api/auth/v1/login', { VITE_PROXY_AUTH_PORT: '0' })).toBe(8081);
    expect(apiTarget('/api/auth/v1/login', { VITE_PROXY_AUTH_PORT: '65536' })).toBe(8081);
    expect(apiTarget('/api/other/v1/data', {})).toBeUndefined();
  });
});
