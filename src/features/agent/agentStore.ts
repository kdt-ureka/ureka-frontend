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
  | { status: 'error'; conversationId: string | null };

export type AgentState =
  | { phase: 'hidden' }
  /** Figma Agent-001 · 추천하기 판단: 말풍선 ‘아직 못 골랐다면 도와드릴게요!’ */
  | { phase: 'offer'; keyword: AgentKeyword }
  /** Figma Agent-001 · 지금은 괜찮아요 클릭 후: 발견 페이지로 안내하는 말풍선 */
  | { phase: 'guide' }
  /** Figma Agent-001 · 사용자가 같이 골라보기 클릭: 보던 화면 위의 모달 */
  | { phase: 'result'; keyword: AgentKeyword; result: AgentResult };

export const agentStore = createStore<AgentState>(() => ({ phase: 'hidden' }));

/** 판단 결과가 추천하기일 때 부른다. 판단을 요청하는 브라우저용 API가 정해지면 그 응답으로 연결한다 */
export function offerAgent(keyword: AgentKeyword) {
  agentStore.setState({ phase: 'offer', keyword }, true);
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
