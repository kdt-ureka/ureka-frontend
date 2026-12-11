import type { AgentVisitRecord } from '@/app/api/contract';

/**
 * 체류시간 Agent의 이번 방문 기록(ureka-docs 체류시간_agent_계약_초안 · 방문 기록 정리 규칙 #183).
 * 탭 안 메모리에만 둔다. 검색어 원문은 남기지 않는다.
 * - 작품: 다시 연 것도 합치지 않고 연 순서대로. 인물 화면에서 열었으면 그 인물 ID를 함께
 * - 인물: 검색 결과에서 누른 인물을 한 줄로 합쳐 횟수를 세고, 마지막으로 누른 시점이 오래된 인물부터
 * - 검색: 횟수만
 * 중복 정리·50편/20명 상한은 chat이 한다.
 */
interface Visit {
  visitId: string;
  openedContents: AgentVisitRecord['openedContents'];
  people: Map<string, { count: number; lastClick: number }>;
  searchCount: number;
  clicks: number;
}

function newVisit(): Visit {
  return { visitId: crypto.randomUUID(), openedContents: [], people: new Map(), searchCount: 0, clicks: 0 };
}

let visit = newVisit();

/** 로그아웃·계정 전환 때 지금 방문을 버리고 새로 시작한다 */
export function resetVisit() {
  visit = newVisit();
}

export function recordContentOpen(contentId: string, from: { source: 'SEARCH' | 'OTHER' } | { source: 'PERSON'; personId: string }) {
  visit.openedContents.push({ contentId, source: from.source, personId: from.source === 'PERSON' ? from.personId : null });
}

export function recordPersonClick(personId: string) {
  const person = visit.people.get(personId) ?? { count: 0, lastClick: 0 };
  visit.clicks += 1;
  visit.people.set(personId, { count: person.count + 1, lastClick: visit.clicks });
}

export function recordSearch() {
  visit.searchCount += 1;
}

/** API-CHAT-018 요청 본문. 같은 방문을 다시 보낼 때도 같은 ID와 기록을 쓴다 */
export function visitRecord(): AgentVisitRecord {
  return {
    visitId: visit.visitId,
    openedContents: visit.openedContents.map((item) => ({ ...item })),
    clickedPeople: [...visit.people.entries()]
      .sort(([, a], [, b]) => a.lastClick - b.lastClick)
      .map(([personId, { count }]) => ({ personId, count })),
    searchCount: visit.searchCount,
  };
}
