import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createIdempotencyKey } from '@/app/api/chat';
import { apiRequest } from '@/app/api/client';
import { endpoints, type WatchClick, type WatchProvider } from '@/app/api/contract';
import { ensureGuestToken, getSessionGeneration, sessionStore } from '@/app/api/session';
import { notify } from '@/app/notice';
import { recordWatch } from '@/features/agent/visit';
import { ratingEligibleQuery } from '@/features/evaluation/api';

const FAILED = '시청처로 이동하지 못했어요. 다시 시도해 주세요.';

export const isWatchable = (provider: WatchProvider) => provider.available;

async function recordWatchClick(contentId: string, ottProviderId: string, recommendationRunId?: string) {
  const { accessToken, guestToken } = sessionStore.getState();
  if (!accessToken && !guestToken) await ensureGuestToken();
  return apiRequest<WatchClick>(endpoints.watchClicks(contentId), {
    method: 'POST',
    body: { ottProviderId, ...(recommendationRunId && { recommendationRunId }) },
    idempotencyKey: createIdempotencyKey(),
  });
}

function isWebUrl(value: string) {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

/**
 * 보러 가기 링크는 클릭을 기록한 응답으로만 받는다.
 * 응답을 기다린 뒤 창을 열면 브라우저가 팝업으로 막으므로 클릭 시점에 빈 창을 먼저 연다.
 */
export function useWatchLink(contentId: string, recommendationRunId?: string) {
  const [pending, setPending] = useState(false);
  const queryClient = useQueryClient();

  const open = async (ottProviderId: string) => {
    if (pending) return;
    // 보러 가기를 누르면 이번 방문은 탐색이 끝난 것으로 보고 체류시간 Agent 판단을 하지 않는다(#131 팀 결정)
    recordWatch();
    const popup = window.open('about:blank', '_blank');
    if (popup) popup.opener = null;
    setPending(true);
    try {
      const eligibility = ratingEligibleQuery(getSessionGeneration());
      const { targetUrl } = await recordWatchClick(contentId, ottProviderId, recommendationRunId);
      if (recommendationRunId) void queryClient.invalidateQueries({ queryKey: eligibility.queryKey });
      if (!isWebUrl(targetUrl)) throw new Error('INVALID_TARGET_URL');
      if (popup) popup.location.href = targetUrl;
      else window.location.href = targetUrl;
    } catch {
      popup?.close();
      notify(FAILED);
    } finally {
      setPending(false);
    }
  };

  return { open, pending };
}
