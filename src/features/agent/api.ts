import type { AgentKeyword, AgentResult } from './agentStore';

/**
 * ‘같이 골라보기’ 접수(Agent 전용 API)와 결과 조회.
 * 브라우저용 API의 경로·필드는 아직 정해지지 않았다(ureka-docs 체류시간_agent_계약_초안, ureka-chat#82).
 * 정해지면 접수 응답의 chatRequestId로 API-CHAT-015를 조회해 결과를 채운다. 그 전까지는 요청 오류로 처리한다.
 */
export async function requestAgentRecommendation(keyword: AgentKeyword): Promise<Exclude<AgentResult, { status: 'loading' }>> {
  void keyword;
  return Promise.reject(new Error('Agent API가 아직 정해지지 않았습니다'));
}
