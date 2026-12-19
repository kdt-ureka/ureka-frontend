import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useStore } from 'zustand';
import { createIdempotencyKey } from '@/app/api/chat';
import { ApiError } from '@/app/api/ApiError';
import { returnPathOf } from '@/app/returnPath';
import { CONVERSATION_ENTRY, conversationPath, multiChatEnabled } from '@/features/chat/conversationRoutes';
import { createPersona, personasQuery, type PersonaPreferencesInput } from './api';
import { RECOMMEND_ENTRY_PATH } from './entry';
import { resetSetup, setupStore } from './setupStore';

/** PD 이슈 #163: 아무것도 고르지 않은 취향(세 단계를 모두 건너뛴 것과 같다) */
export const EMPTY_PREFERENCES: PersonaPreferencesInput = { genreIds: [], ottProviderIds: [], countryCodes: [] };

/**
 * PD 이슈 #163 X(온보딩 닫기).
 * - 다시 설정하기로 들어왔으면 바꾸지 않고 원래 대화로 돌아간다.
 * - 처음이면 세 단계를 모두 건너뛴 것과 같은 빈 취향으로 페르소나를 만들어, 닫아도 유레카 추천을 쓸 수 있게 한다.
 *   그 뒤 온보딩 전에 가려던 곳(추천 질문이 있으면 추천)으로, 없으면 홈으로 간다.
 */
export function useCloseOnboarding() {
  const navigate = useNavigate();
  const { state: routeState } = useLocation();
  const queryClient = useQueryClient();
  const editingPersonaId = useStore(setupStore, (state) => state.editingPersonaId);
  const idempotencyKey = useRef(createIdempotencyKey());

  const leave = async () => {
    resetSetup();
    if (typeof routeState?.recommendationPrompt === 'string') {
      await navigate(RECOMMEND_ENTRY_PATH, { replace: true, state: routeState });
      return;
    }
    await navigate(returnPathOf(routeState, '/'), { replace: true });
  };

  const create = useMutation({
    mutationFn: () => createPersona(EMPTY_PREFERENCES, idempotencyKey.current),
    onSuccess: async (persona) => {
      const current = queryClient.getQueryData(personasQuery.queryKey);
      if (current) queryClient.setQueryData(personasQuery.queryKey, { ...current, customPersona: persona });
      await leave();
    },
    onError: async (error) => {
      if (!(error instanceof ApiError) || error.code !== 'PERSONA_CUSTOM_EXISTS') return;
      await queryClient.invalidateQueries({ queryKey: personasQuery.queryKey });
      await leave();
    },
  });

  const close = () => {
    if (editingPersonaId) {
      resetSetup();
      const returnId = routeState?.returnConversationId;
      const target = multiChatEnabled()
        ? typeof returnId === 'string'
          ? conversationPath(returnId)
          : CONVERSATION_ENTRY
        : `/chat/${encodeURIComponent(editingPersonaId)}`;
      void navigate(target, { replace: true });
      return;
    }
    create.mutate();
  };

  return { close, closing: create.isPending || create.isSuccess, error: create.isError ? create.error : null };
}
