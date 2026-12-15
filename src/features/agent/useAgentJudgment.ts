import { useEffect } from 'react';
import { getSessionGeneration } from '@/app/api/session';
import { dismissAgent, offerAgent } from './agentStore';
import { requestAgentJudgment } from './api';
import { isCurrentVisit, judgmentDue, markJudged, syncVisitOwner, visitRecord } from './visit';

const inFlight = new Set<string>();

/**
 * 탐색 7분이 지나면 방문 기록으로 판단을 요청하고(API-CHAT-018), 추천하기면 결과가 오는 즉시 말풍선을 띄운다.
 * 팀 결정(12/11): 보러 가기 전의 모든 화면이 탐색이고, 탭이 뒤에 있던 시간도 넣는다. 회원일 때만 보낸다
 */
export function useAgentJudgment(memberId: string | null | undefined) {
  useEffect(() => {
    if (memberId === undefined) return;
    if (syncVisitOwner(memberId)) dismissAgent();
    if (memberId === null) return;

    const generation = getSessionGeneration();
    const send = () => {
      if (getSessionGeneration() !== generation || !judgmentDue().due) return;
      const record = visitRecord();
      const id = record.visitId;
      if (inFlight.has(id)) return;
      inFlight.add(id);
      requestAgentJudgment(record)
        .then((offer) => {
          if (getSessionGeneration() !== generation || !isCurrentVisit(id)) return;
          markJudged();
          if (offer) offerAgent(offer);
        })
        .catch(() => {
          // 판단 실패는 개입하지 않는 것으로 본다(Agent 계약). 다음 화면 로드 때 같은 기록으로 다시 시도한다
        })
        .finally(() => {
          inFlight.delete(id);
        });
    };
    const { due, at } = judgmentDue();
    if (!due) return;
    const timer = setTimeout(send, Math.max(0, at - Date.now()));
    return () => clearTimeout(timer);
  }, [memberId]);
}
