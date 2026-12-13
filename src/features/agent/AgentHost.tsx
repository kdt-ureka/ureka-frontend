import { useQueryClient } from '@tanstack/react-query';
import { useStore } from 'zustand';
import { quotaQuery } from '@/features/chat/api';
import { AgentBubble } from './AgentBubble';
import { AgentResultModal } from './AgentResultModal';
import { agentStore, showAgentResult } from './agentStore';
import { acceptAgentOffer } from './api';

/** 체류시간 Agent(#131). 판단 결과에 따라 말풍선 → 결과 화면 → 이동을 보여 준다. 탐색 화면의 main 맨 앞에 둔다 */
export function AgentHost() {
  const state = useStore(agentStore);
  const queryClient = useQueryClient();
  if (state.phase === 'hidden') return null;
  if (state.phase === 'result') return <AgentResultModal keyword={state.keyword} result={state.result} />;
  if (state.phase === 'guide') return <AgentBubble kind="guide" />;
  const { keyword, offerId, preview } = state;
  const accept = () => {
    if (import.meta.env.DEV && preview) {
      void import('./devPreview').then((module) => module.previewAccept(keyword));
      return;
    }
    showAgentResult(keyword, { status: 'loading' });
    // 기다리는 동안 닫았다면 결과가 와도 다시 열지 않는다
    const settle = (result: Parameters<typeof showAgentResult>[1]) => {
      // 접수되면 새 대화가 생긴다. 창을 닫았어도 최근 대화 목록과 남은 채팅 횟수를 새로 읽는다(PD 답변 12/12)
      if (result.status !== 'loading' && result.conversationId) {
        void queryClient.invalidateQueries({ queryKey: ['conversations'] });
        void queryClient.invalidateQueries({ queryKey: quotaQuery.queryKey });
      }
      if (agentStore.getState().phase === 'result') showAgentResult(keyword, result);
    };
    acceptAgentOffer(offerId).then(settle, () => settle({ status: 'error', conversationId: null }));
  };
  return <AgentBubble kind="offer" onAccept={accept} />;
}
