import { createStore } from 'zustand/vanilla';
import type { RecommendationItem } from '@/app/api/contract';

/** 판단 키워드. 장르 이름 하나 또는 인물 이름 하나(체류시간 Agent 계약 초안 · 결과와 화면) */
export interface AgentKeyword {
  type: 'GENRE' | 'PERSON';
  name: string;
}

/** Agent 결과 화면의 상태. 1~2편은 items가 그만큼만 온다 */
export type AgentResult =
  | { status: 'loading' }
  | { status: 'done'; conversationId: string; items: RecommendationItem[] }
  | { status: 'empty'; conversationId: string }
  /** code: 접수 전 거절의 오류 코드(만료 · 대화 상한 · 채팅 한도 등). 화면 문구는 아직 정해지지 않아 같은 오류 안내를 쓴다 */
  | { status: 'error'; conversationId: string | null; code?: string };

export type AgentState =
  | { phase: 'hidden' }
  /** Figma Agent-001 · 추천하기 판단: 말풍선 ‘아직 못 골랐다면 도와드릴게요!’ */
  /** preview: 개발용 미리보기(?agent=offer). 같이 골라보기를 눌러도 API를 부르지 않는다 */
  | { phase: 'offer'; keyword: AgentKeyword; offerId: string; expiresAt: string; preview?: boolean }
  /** Figma Agent-001 · 지금은 괜찮아요 클릭 후: 발견 페이지로 안내하는 말풍선 */
  | { phase: 'guide' }
  /** Figma Agent-001 · 사용자가 같이 골라보기 클릭: 보던 화면 위의 모달 */
  | { phase: 'result'; keyword: AgentKeyword; result: AgentResult };

export const agentStore = createStore<AgentState>(() => ({ phase: 'hidden' }));

/** 판단(API-CHAT-018) 결과가 추천하기일 때 제안을 받아 말풍선을 띄운다 */
export function offerAgent(offer: { offerId: string; expiresAt: string; keyword: AgentKeyword; preview?: boolean }) {
  agentStore.setState({ phase: 'offer', ...offer }, true);
}

/** ‘지금은 괜찮아요’: 차감·대화 없이 말풍선을 발견 안내로 바꾼다 */
export function declineAgent() {
  agentStore.setState({ phase: 'guide' }, true);
}

/** Figma Agent-001 · 사용자가 X로 닫음: 에이전트를 화면에서 없앤다 */
export function dismissAgent() {
  agentStore.setState({ phase: 'hidden' }, true);
}

export function showAgentResult(keyword: AgentKeyword, result: AgentResult) {
  agentStore.setState({ phase: 'result', keyword, result }, true);
}
