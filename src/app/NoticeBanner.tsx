import { queryOptions, useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { apiRequest } from './api/client';
import { endpoints, type PublicNotice } from './api/contract';
import styles from './AppShell.module.css';

const POLL_MS = 60_000;
const HEIGHT_VARIABLE = '--notice-banner-height';

const publicNoticeQuery = queryOptions({
  queryKey: ['public-notice'],
  queryFn: async ({ signal }) => (await apiRequest<{ notice: PublicNotice | null }>(endpoints.publicNotice, { signal })).notice,
  refetchInterval: POLL_MS,
  retry: false,
});

/** 장애 공지. 조회에 실패해도 사용자 기능을 막지 않도록 배너만 숨긴다 */
export function NoticeBanner() {
  const notice = useQuery(publicNoticeQuery);
  const ref = useRef<HTMLElement>(null);
  const message = notice.data?.message;

  // 채팅방은 화면 높이를 꽉 채우므로 배너만큼 줄여야 입력창이 밀려나지 않는다
  useEffect(() => {
    if (!ref.current) return;
    const root = document.documentElement;
    root.style.setProperty(HEIGHT_VARIABLE, `${ref.current.offsetHeight}px`);
    return () => {
      root.style.removeProperty(HEIGHT_VARIABLE);
    };
  }, [message]);

  if (!message) return null;
  return (
    <aside ref={ref} className={styles.banner} aria-label="서비스 공지">
      {message}
    </aside>
  );
}
