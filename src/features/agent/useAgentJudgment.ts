import { useEffect } from 'react';
import { offerAgent } from './agentStore';
import { requestAgentJudgment } from './api';
import { judgmentDue, markJudged, visitRecord } from './visit';

let inFlight = false;

/**
 * 탐색 7분이 지나면 방문 기록으로 판단을 요청하고(API-CHAT-018), 추천하기면 결과가 오는 즉시 말풍선을 띄운다.
 * 팀 결정(12/11): 보러 가기 전의 모든 화면이 탐색이고, 탭이 뒤에 있던 시간도 넣는다. 회원일 때만 보낸다.
 * startedAt은 회원으로 확인된 방문의 시작 시각이다(#142). 바뀌면 그 시각에 맞춰 타이머를 다시 건다
 */
export function useAgentJudgment(startedAt: number | null) {
  useEffect(() => {
    if (startedAt === null) return;
    const send = () => {
      const { due, at } = judgmentDue();
      if (inFlight || !due || Date.now() < at) return;
      inFlight = true;
      requestAgentJudgment(visitRecord())
        .then((offer) => {
          markJudged();
          if (offer) offerAgent(offer);
        })
        .catch(() => {
          // 판단 실패는 개입하지 않는 것으로 본다(Agent 계약). 다음 화면 로드 때 같은 기록으로 다시 시도한다
        })
        .finally(() => {
          inFlight = false;
        });
    };
    const { due, at } = judgmentDue();
    if (!due) return;
    const timer = setTimeout(send, Math.max(0, at - Date.now()));
    return () => clearTimeout(timer);
  }, [startedAt]);
}
