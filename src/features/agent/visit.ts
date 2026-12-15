import type { AgentVisitRecord } from '@/app/api/contract';

/**
 * 체류시간 Agent의 이번 방문 기록(ureka-docs 체류시간_agent_계약_초안 · 방문 기록 정리 규칙 #183).
 * 검색어 원문은 남기지 않는다. 중복 정리·50편/20명 상한은 chat이 한다.
 * - 작품: 다시 연 것도 합치지 않고 연 순서대로. 인물 화면에서 열었으면 그 인물 ID를 함께
 * - 인물: 검색 결과에서 누른 인물을 한 줄로 합쳐 횟수를 세고, 마지막으로 누른 시점이 오래된 인물부터
 * - 검색: 횟수만
 * 팀 결정(12/11 #131 스레드): 새로고침하거나 다른 화면에 다녀와도 같은 방문이다.
 * 그래서 탭마다 따로인 sessionStorage에 둔다(탭을 닫으면 끝난다)
 * 7분은 회원의 로그인이 처음 확인된 때부터 센다(#142, ureka-docs#206). 그 전의 기록은 버린다
 */
interface Visit {
  visitId: string;
  /** 이 방문의 회원. 로그인이 확인되기 전에는 null이고, 그동안의 기록은 판단에 쓰지 않는다 */
  owner: string | null;
  /** 방문 시작 시각(ms). 회원으로 확인된 때다. 탭이 뒤에 있던 시간도 7분에 넣는다 */
  startedAt: number;
  openedContents: AgentVisitRecord['openedContents'];
  people: Array<{ personId: string; count: number; lastClick: number }>;
  searchCount: number;
  clicks: number;
  /** 판단을 이미 받았다(방문당 한 번) */
  judged: boolean;
  /** ‘보러 가기’를 눌렀다. 이후로는 판단을 요청하지 않는다 */
  watched: boolean;
}

const KEY = 'ureka.agentVisit';

function newVisit(startedAt = Date.now(), owner: string | null = null): Visit {
  return {
    visitId: crypto.randomUUID(),
    owner,
    startedAt,
    openedContents: [],
    people: [],
    searchCount: 0,
    clicks: 0,
    judged: false,
    watched: false,
  };
}

function load(): Visit {
  try {
    const saved = sessionStorage.getItem(KEY);
    if (saved) return JSON.parse(saved) as Visit;
  } catch {
    // 저장소를 못 쓰면 이 화면의 메모리로만 기록한다
  }
  return newVisit();
}

let visit = load();

function save() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(visit));
  } catch {
    // 저장소를 못 쓰면 메모리로만 기록한다
  }
}

/** 지금 방문을 버리고 새로 시작한다. 테스트에서 지난 시각의 회원 방문을 만들 때 쓴다 */
export function resetVisit(startedAt?: number, owner: string | null = null) {
  visit = newVisit(startedAt, owner);
  save();
}

/**
 * 회원 로그인이 확인되면 부른다. 같은 회원의 방문(같은 탭 새로고침)이면 시작 시각과 기록을 그대로 두고,
 * 로그인 전 방문이거나 다른 회원의 방문이면 버리고 지금부터 새로 센다. 돌려주는 값은 방문 시작 시각이다
 */
export function claimVisit(userId: string) {
  if (visit.owner !== userId) resetVisit(Date.now(), userId);
  return visit.startedAt;
}

/** 비회원으로 확인되면(로그아웃 포함) 회원의 방문을 버린다 */
export function releaseVisit() {
  if (visit.owner !== null) resetVisit();
}

export function recordContentOpen(contentId: string, from: { source: 'SEARCH' | 'OTHER' } | { source: 'PERSON'; personId: string }) {
  visit.openedContents.push({ contentId, source: from.source, personId: from.source === 'PERSON' ? from.personId : null });
  save();
}

export function recordPersonClick(personId: string) {
  visit.clicks += 1;
  const person = visit.people.find((item) => item.personId === personId);
  if (person) {
    person.count += 1;
    person.lastClick = visit.clicks;
  } else {
    visit.people.push({ personId, count: 1, lastClick: visit.clicks });
  }
  save();
}

export function recordSearch() {
  visit.searchCount += 1;
  save();
}

/** 작품 ‘보러 가기’를 누르면 이번 방문의 체류 판단은 하지 않는다(팀 결정: 보러 가기 전의 모든 화면이 탐색) */
export function recordWatch() {
  visit.watched = true;
  save();
}

export function markJudged() {
  visit.judged = true;
  save();
}

/** 7분 판단을 보낼 수 있는 방문인지와, 보낼 수 있는 시각 */
export function judgmentDue(): { due: boolean; at: number } {
  return { due: visit.owner !== null && !visit.judged && !visit.watched, at: visit.startedAt + AGENT_DWELL_MS };
}

/** 탐색 7분(체류시간 Agent 계약) */
export const AGENT_DWELL_MS = 7 * 60 * 1000;

/** API-CHAT-018 요청 본문. 같은 방문을 다시 보낼 때도 같은 ID와 기록을 쓴다 */
export function visitRecord(): AgentVisitRecord {
  return {
    visitId: visit.visitId,
    openedContents: visit.openedContents.map((item) => ({ ...item })),
    clickedPeople: [...visit.people].sort((a, b) => a.lastClick - b.lastClick).map(({ personId, count }) => ({ personId, count })),
    searchCount: visit.searchCount,
  };
}
