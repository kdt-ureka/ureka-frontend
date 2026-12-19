import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, classifyApiError } from '@/app/api/ApiError';
import { createIdempotencyKey, sendChatMessage, type ChatOutcome } from '@/app/api/chat';
import type { ChatConditions, Message, Quota, RecommendationResult } from '@/app/api/contract';
import { ensureGuestToken, sessionStore } from '@/app/api/session';
import { notify } from '@/app/notice';
import { chatHistoryQuery, conversationsQuery, memberChatHistoryQuery, quotaQuery } from './api';

export type TurnStatus = 'streaming' | 'done' | 'failed' | 'unknown';

export interface ChatTurn {
  id: string;
  userText: string;
  status: TurnStatus;
  text: string;
  recommendation: RecommendationResult | null;
  conditions?: ChatConditions;
  agentAlternativeIndex?: number;
  idempotencyKey: string;
  /** 서버가 접수한 요청의 최종 실패를 재시도할 때는 새 키를 사용한다 */
  accepted: boolean;
  failure?: { code: string; quotaCharged: boolean };
  /** 서버가 이 턴에 준 사용자 메시지. 다시 읽은 대화와 겹치지 않게 가린다 */
  userMessageIds: string[];
  requestConversationId?: string | null;
}

/** 화면에 살아 있는 턴과 같은 메시지를 기록에서 뺀다. 포커스 복귀나 재연결로 대화를 다시 읽어도 두 번 보이지 않는다 */
export function visibleHistory(history: Message[], turns: ChatTurn[]) {
  const owned = new Set(turns.flatMap((turn) => turn.userMessageIds));
  let hidden = false;
  return history.filter((message) => {
    if (message.role === 'USER') hidden = owned.has(message.messageId);
    return !hidden;
  });
}

interface SendInput {
  text: string;
  conditions?: ChatConditions;
  agentAlternativeIndex?: number;
}

export interface UseChatSessionOptions {
  personaId: string;
  conversationId?: string | null;
  onConversation?: (id: string) => void;
  /** 서버가 한도 초과로 거절해 접수되지 않은 문구를 입력창으로 돌려준다 */
  onRejected: (text: string) => void;
}

export function useChatSession({ personaId, conversationId, onConversation, onRejected }: UseChatSessionOptions) {
  const queryClient = useQueryClient();
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [limitReached, setLimitReached] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);
  const resolvedConversation = useRef(conversationId);
  const historyOptions = () =>
    resolvedConversation.current === undefined ? chatHistoryQuery(personaId) : memberChatHistoryQuery(resolvedConversation.current);

  const patchTurn = useCallback((id: string, patch: (turn: ChatTurn) => Partial<ChatTurn>) => {
    setTurns((current) => current.map((turn) => (turn.id === id ? { ...turn, ...patch(turn) } : turn)));
  }, []);

  // 화면을 떠나면 스트림을 끊는다. 재전송은 하지 않고 돌아오면 저장된 대화를 불러온다
  useEffect(() => () => controllerRef.current?.abort(), []);

  const owning = (turn: ChatTurn, userMessageId?: string) =>
    userMessageId && !turn.userMessageIds.includes(userMessageId) ? [...turn.userMessageIds, userMessageId] : turn.userMessageIds;

  const applyOutcome = (id: string, outcome: ChatOutcome) => {
    if (outcome.status === 'completed') patchTurn(id, () => ({ status: 'done' }));
    else if (outcome.status === 'failed') {
      // 서버가 실패로 기록한 요청이다. 같은 키로는 같은 실패만 돌아오므로 접수된 것으로 본다
      patchTurn(id, () => ({ status: 'failed', text: '', recommendation: null, accepted: true, failure: outcome }));
    } else patchTurn(id, () => ({ status: 'unknown', text: '', recommendation: null }));
  };

  const run = async (turn: ChatTurn) => {
    const controller = new AbortController();
    controllerRef.current = controller;
    let accepted = false;
    const accept = (id: string, userMessageId?: string) => {
      accepted = true;
      patchTurn(turn.id, (current) => ({ accepted: true, userMessageIds: owning(current, userMessageId) }));
      if (resolvedConversation.current === null) {
        resolvedConversation.current = id;
        onConversation?.(id);
        void queryClient.invalidateQueries({ queryKey: conversationsQuery.queryKey });
      }
    };
    try {
      if (!sessionStore.getState().accessToken) await ensureGuestToken();
      const outcome = await sendChatMessage({
        personaId,
        conversationId: turn.requestConversationId,
        text: turn.userText,
        conditions: turn.conditions,
        agentAlternativeIndex: turn.agentAlternativeIndex,
        idempotencyKey: turn.idempotencyKey,
        signal: controller.signal,
        onReplay: ({ conversationId: id, userMessageId }) => accept(id, userMessageId),
        onEvent: (event) => {
          if (event.event === 'accepted') {
            accept(event.data.conversationId, event.data.userMessageId);
            queryClient.setQueryData<Quota>(quotaQuery.queryKey, event.data.quota);
          } else if (event.event === 'delta') {
            patchTurn(turn.id, (current) => ({ text: current.text + event.data.text }));
          } else if (event.event === 'result') {
            patchTurn(turn.id, () => ({ recommendation: event.data.recommendation }));
          }
        },
      });
      if (controller.signal.aborted) return;
      applyOutcome(turn.id, outcome);
      // 읽기에 실패하면 unknown으로 남아 사용자가 다시 확인할 수 있다
      if (outcome.status === 'finished') await resync();
      void queryClient.invalidateQueries({ queryKey: conversationsQuery.queryKey });
      if (outcome.status !== 'unknown') void queryClient.invalidateQueries({ queryKey: quotaQuery.queryKey });
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && classifyApiError(error) === 'quota') {
        setLimitReached(true);
        setTurns((current) => current.filter((item) => item.id !== turn.id));
        onRejected(turn.userText);
        const quota = queryClient.getQueryData<Quota>(quotaQuery.queryKey);
        if (quota) queryClient.setQueryData<Quota>(quotaQuery.queryKey, { ...quota, used: quota.limit, remaining: 0 });
        return;
      }
      if (error instanceof ApiError && error.code === 'CHAT_REQUEST_IN_PROGRESS') {
        // 다른 탭의 답변 때문에 접수되지 않았다. 차감도 없으므로 입력을 돌려준다
        setTurns((current) => current.filter((item) => item.id !== turn.id));
        onRejected(turn.userText);
        notify('이전 답변이 끝나면 다시 보내 주세요.');
        void queryClient.invalidateQueries({ queryKey: historyOptions().queryKey });
        return;
      }
      if (error instanceof ApiError && error.code === 'CHAT_CONVERSATION_LIMIT_EXCEEDED') {
        setTurns((current) => current.filter((item) => item.id !== turn.id));
        onRejected(turn.userText);
        notify('대화가 10개 있어요. 최근 대화에서 기존 대화 하나를 삭제한 뒤 다시 보내 주세요.');
        void queryClient.invalidateQueries({ queryKey: conversationsQuery.queryKey });
        return;
      }
      // 접수 뒤의 오류는 답변이 저장됐는지 알 수 없다. 실패로 단정해 다시 보내면 이중 차감된다
      patchTurn(turn.id, () => ({
        status: accepted ? 'unknown' : 'failed',
        text: '',
        recommendation: null,
        failure: !accepted && error instanceof ApiError ? { code: error.code, quotaCharged: false } : undefined,
      }));
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
    }
  };

  const sending = turns.some((turn) => turn.status === 'streaming');

  const send = ({ text, conditions, agentAlternativeIndex }: SendInput) => {
    if (sending || controllerRef.current) return;
    const turn: ChatTurn = {
      id: createIdempotencyKey(),
      userText: text,
      status: 'streaming',
      text: '',
      recommendation: null,
      conditions,
      agentAlternativeIndex,
      idempotencyKey: createIdempotencyKey(),
      accepted: false,
      userMessageIds: [],
      requestConversationId: resolvedConversation.current,
    };
    setTurns((current) => [...current, turn]);
    void run(turn);
  };

  const retry = (id: string) => {
    if (sending || controllerRef.current) return;
    const turn = turns.find((item) => item.id === id);
    if (!turn) return;
    // 접수 전 실패는 서버 처리 여부를 모르니 같은 키로, 접수 뒤 실패는 끝난 요청이라 새 키로 보낸다
    const next: ChatTurn = {
      ...turn,
      status: 'streaming',
      text: '',
      recommendation: null,
      accepted: false,
      failure: undefined,
      idempotencyKey: turn.accepted ? createIdempotencyKey() : turn.idempotencyKey,
      requestConversationId: turn.accepted ? resolvedConversation.current : turn.requestConversationId,
    };
    patchTurn(id, () => next);
    void run(next);
  };

  /** 상태를 모르는 답변을 서버 기록으로 맞춘다. 기록에 끝난 턴이 모두 있으므로 진행 중인 턴만 남긴다 */
  const resync = async () => {
    const history = historyOptions();
    if (resolvedConversation.current === undefined) {
      await queryClient.refetchQueries({ queryKey: history.queryKey });
    } else {
      try {
        await queryClient.fetchQuery(history);
      } catch {
        // 기존 턴을 남겨 사용자가 다시 확인할 수 있게 한다.
      }
    }
    await queryClient.invalidateQueries({ queryKey: quotaQuery.queryKey });
    if (queryClient.getQueryState(history.queryKey)?.status === 'success') {
      setTurns((current) => current.filter((turn) => turn.status === 'streaming'));
    }
  };

  /** 대화를 지운 뒤 화면에 남은 턴을 비운다 */
  const clear = () => setTurns([]);

  return { turns, sending, limitReached, send, retry, resync, clear };
}
