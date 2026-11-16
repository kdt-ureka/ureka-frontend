import { seedUser } from '@/mocks/data';
import { mockState } from '@/mocks/state';

const AT = '2026-11-04T21:00:00+09:00';

/** Figma SEARCH-001·002의 최근 검색어 세 개. PageStory가 매번 초기화하는 mockState만 채운다 */
export function seedRecentSearches() {
  mockState.recentSearches[seedUser.userId] = ['미드나잇 런', '타임슬립', '데드나잇'].map((query, index) => ({
    recentSearchId: `story-recent-${index + 1}`,
    query,
    searchedAt: AT,
  }));
}
