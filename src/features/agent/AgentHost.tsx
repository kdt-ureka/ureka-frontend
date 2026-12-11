import { useStore } from 'zustand';
import { AgentBubble } from './AgentBubble';
import { AgentResultModal } from './AgentResultModal';
import { agentStore, showAgentResult } from './agentStore';
import { requestAgentRecommendation } from './api';

/** 체류시간 Agent(#131). 판단 결과에 따라 말풍선 → 결과 화면 → 이동을 보여 준다. 탐색 화면의 main 맨 앞에 둔다 */
export function AgentHost() {
  const state = useStore(agentStore);
  if (state.phase === 'hidden') return null;
  if (state.phase === 'result') return <AgentResultModal keyword={state.keyword} result={state.result} />;
  if (state.phase === 'guide') return <AgentBubble kind="guide" />;
  const { keyword } = state;
  const accept = () => {
    showAgentResult(keyword, { status: 'loading' });
    // 기다리는 동안 닫았다면 결과가 와도 다시 열지 않는다
    const settle = (result: Parameters<typeof showAgentResult>[1]) => {
      if (agentStore.getState().phase === 'result') showAgentResult(keyword, result);
    };
    requestAgentRecommendation(keyword).then(settle, () => settle({ status: 'error', conversationId: null }));
  };
  return <AgentBubble kind="offer" onAccept={accept} />;
}
