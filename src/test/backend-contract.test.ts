import { describe, expect, it } from 'vitest';
import { apiTarget } from '@/app/api/devProxy';
import { endpoints } from '@/app/api/contract';

describe('API 명세 v1.0 경로', () => {
  it.each([
    [endpoints.guestTokens, '/api/auth/v1/guest-tokens'],
    [endpoints.tokenRefresh, '/api/auth/v1/token/refresh'],
    [endpoints.logout, '/api/auth/v1/logout'],
    [endpoints.login, '/api/auth/v1/login'],
    [endpoints.users, '/api/auth/v1/users'],
    [endpoints.me, '/api/auth/v1/users/me'],
    [endpoints.terms, '/api/auth/v1/terms'],
    [endpoints.personas, '/api/chat/v1/personas'],
    [endpoints.chatRequest('r'), '/api/chat/v1/chat-requests/r'],
    [endpoints.messageQuota, '/api/chat/v1/message-quota'],
    [endpoints.ignoredContent('c'), '/api/chat/v1/users/me/ignored-contents/c'],
    [endpoints.watchClicks('c'), '/api/chat/v1/contents/c/watch-clicks'],
    [endpoints.catalogs, '/api/content/v1/catalogs'],
    [endpoints.search, '/api/content/v1/search'],
    [endpoints.recentSearches, '/api/content/v1/users/me/recent-searches'],
  ])('%s', (actual, expected) => {
    expect(actual).toBe(expected);
  });
});

describe('개발 프록시 (레포 README 로컬 포트: auth 8081, chat 8082, content 8083, ops 8084)', () => {
  it.each([
    ['/api/auth/v1/login', 8081],
    ['/api/auth/v1/email-verifications', 8081],
    ['/api/auth/v1/terms', 8081],
    ['/api/auth/v1/account-availability?field=nickname', 8081],
    ['/api/auth/v1/users', 8081],
    ['/api/auth/v1/users/me', 8081],
    ['/api/chat/v1/users/me/preferences', 8082],
    ['/api/chat/v1/personas/p/chat-requests', 8082],
    ['/api/chat/v1/conversations', 8082],
    ['/api/chat/v1/chat-requests/r', 8082],
    ['/api/chat/v1/message-quota', 8082],
    ['/api/chat/v1/recommendations', 8082],
    ['/api/content/v1/catalogs', 8083],
    ['/api/chat/v1/contents/c/watch-clicks', 8082],
    ['/api/content/v1/search?q=a', 8083],
    ['/api/content/v1/people/p/contents', 8083],
    ['/api/content/v1/users/me/recent-searches/r', 8083],
    ['/api/chat/v1/users/me/ignored-contents/c', 8082],
    ['/api/admin/v1/public-notice', 8084],
  ])('%s → %i', (path, port) => {
    expect(apiTarget(path)).toBe(port);
  });
});
