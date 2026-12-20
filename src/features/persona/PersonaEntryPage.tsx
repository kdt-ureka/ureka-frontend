import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { createIdempotencyKey } from '@/app/api/chat';
import type { PersonaList } from '@/app/api/contract';
import { Navigate, useLocation } from 'react-router-dom';
import { notify } from '@/app/notice';
import { returnState } from '@/app/returnPath';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { StateView } from '@/components/molecules/StateView';
import { LoadError } from '@/features/shared/LoadError';
import { createPersona, personasQuery } from './api';
import { EMPTY_PREFERENCES } from './closeOnboarding';
import { memberRecommendTarget, PERSONA_SETUP_START_PATH, RECOMMEND_ENTRY_PATH } from './entry';

export const GUEST_RECOMMEND_NOTICE = '로그인하면 나만의 AI 페르소나에게 추천받을 수 있어요.';

/** 비회원은 AI 추천을 쓰지 않는다. 안내를 띄우고 로그인으로 보낸 뒤, 로그인하면 이 주소로 돌아와 회원 분기를 다시 탄다 */
function GuestRedirect() {
  const { state } = useLocation();
  useEffect(() => notify(GUEST_RECOMMEND_NOTICE), []);
  return <Navigate to="/login" replace state={returnState(RECOMMEND_ENTRY_PATH, state)} />;
}

/**
 * PD 이슈 #163: 온보딩을 하지 않은 회원도 유레카 탭에 들어오면 온보딩 대신 바로 입력창을 본다.
 * 세 단계를 모두 건너뛴 것과 같은 빈 취향으로 페르소나를 만들고 그 채팅으로 보낸다.
 * 만들지 못하면(서버가 빈 취향을 받지 않는 등) 예전처럼 온보딩으로 보낸다.
 */
function EmptyPersonaRedirect({ personas }: { personas: PersonaList }) {
  const { state } = useLocation();
  const queryClient = useQueryClient();
  const idempotencyKey = useRef(createIdempotencyKey());
  const create = useMutation({
    mutationFn: () => createPersona(EMPTY_PREFERENCES, idempotencyKey.current),
    onSuccess: (persona) => queryClient.setQueryData(personasQuery.queryKey, { ...personas, customPersona: persona }),
  });
  const { mutate } = create;
  useEffect(() => mutate(), [mutate]);
  if (create.isSuccess)
    return (
      <Navigate
        to={memberRecommendTarget({ ...personas, customPersona: create.data }, state?.recommendationPrompt)}
        replace
        state={state}
      />
    );
  if (create.isError) return <Navigate to={PERSONA_SETUP_START_PATH} replace state={state} />;
  return <StateView kind="loading" />;
}

/**
 * `/persona` 주소. 화면을 그리지 않고 갈 곳으로 바로 넘긴다(replace라 뒤로 가기에 남지 않는다).
 * 로그인 복원 중·확인 실패는 바깥 SessionBoundary가 먼저 막으므로 여기서는 member/guest만 온다.
 */
export function PersonaEntryPage() {
  const { state } = useLocation();
  const status = useSessionStatus();
  const isMember = status === 'member';
  // 비회원에게는 목록을 읽지 않는다. 읽으면 쓰지도 않을 비회원 토큰을 받는다
  const personas = useQuery({ ...personasQuery, enabled: isMember });

  if (status === 'guest') return <GuestRedirect />;
  if (!isMember || personas.isPending) return <StateView kind="loading" />;
  // 조회 실패를 '페르소나 없음'으로 보면 이미 만든 회원을 만들기로 보낸다. 재시도를 안내한다
  if (personas.isError) return <LoadError error={personas.error} onRetry={() => void personas.refetch()} />;
  if (!personas.data.customPersona) return <EmptyPersonaRedirect personas={personas.data} />;
  return <Navigate to={memberRecommendTarget(personas.data, state?.recommendationPrompt)} replace state={state} />;
}
