import { useState } from 'react';
import { recordWatch, type ActivityWork } from '@/app/activity';
import { createIdempotencyKey } from '@/app/api/chat';
import { apiRequest } from '@/app/api/client';
import { endpoints, type WatchClick, type WatchProvider } from '@/app/api/contract';
import { ensureGuestToken, sessionStore } from '@/app/api/session';
import { notify } from '@/app/notice';

const FAILED = '시청처로 이동하지 못했어요. 다시 시도해 주세요.';

export const isWatchable = (provider: WatchProvider) => provider.available;

async function recordWatchClick(contentId: string, ottProviderId: string) {
  const { accessToken, guestToken } = sessionStore.getState();
  if (!accessToken && !guestToken) await ensureGuestToken();
  return apiRequest<WatchClick>(endpoints.watchClicks(contentId), {
    method: 'POST',
    body: { ottProviderId },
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
 * work를 주면 이동에 성공한 작품을 이 브라우저의 평가 요청 목록에도 남긴다(EVAL-001, NOTI-002)
 */
export function useWatchLink(contentId: string, work?: ActivityWork) {
  const [pending, setPending] = useState(false);

  const open = async (ottProviderId: string) => {
    if (pending) return;
    const popup = window.open('about:blank', '_blank');
    if (popup) popup.opener = null;
    setPending(true);
    try {
      const { targetUrl } = await recordWatchClick(contentId, ottProviderId);
      if (!isWebUrl(targetUrl)) throw new Error('INVALID_TARGET_URL');
      if (work) recordWatch(work);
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
