import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { notify } from '@/app/notice';
import { returnState } from '@/app/returnPath';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { StateView } from '@/components/molecules/StateView';
import { LoadError } from '@/features/shared/LoadError';
import { personasQuery } from './api';
import { memberRecommendTarget, RECOMMEND_ENTRY_PATH } from './entry';

export const GUEST_RECOMMEND_NOTICE = '로그인하면 나만의 AI 페르소나에게 추천받을 수 있어요.';

/** 비회원은 AI 추천을 쓰지 않는다. 안내를 띄우고 로그인으로 보낸 뒤, 로그인하면 이 주소로 돌아와 회원 분기를 다시 탄다 */
function GuestRedirect() {
  const { state } = useLocation();
  useEffect(() => notify(GUEST_RECOMMEND_NOTICE), []);
  return <Navigate to="/login" replace state={returnState(RECOMMEND_ENTRY_PATH, state)} />;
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
  return <Navigate to={memberRecommendTarget(personas.data, state?.recommendationPrompt)} replace state={state} />;
}
