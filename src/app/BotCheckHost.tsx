import { useEffect, useRef } from 'react';
import { BotCheckDialog } from '@/components/organisms/BotCheckDialog';
import {
  botCheckCancelled,
  botCheckUnavailable,
  markCheckboxShown,
  settleBotCheck,
  showBotCheckDialog,
  turnstileSiteKey,
  useBotCheck,
} from './api/botCheck';
import styles from './BotCheckHost.module.css';

const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
/** 광고 차단·네트워크로 스크립트가 끝내 오지 않으면 이 시간 뒤 재시도 안내로 넘긴다 */
const LOAD_TIMEOUT_MS = 10_000;

/** 쓰는 것만 적은 Turnstile 타입. https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/ */
interface TurnstileRenderOptions {
  sitekey: string;
  /** interaction-only: 체크가 필요할 때만 위젯이 보인다 */
  appearance?: 'always' | 'interaction-only';
  callback: (token: string) => void;
  'error-callback': (errorCode?: string) => void;
  'expired-callback': () => void;
  'timeout-callback': () => void;
  /** 체크박스를 보여 주기 직전에 부른다 */
  'before-interactive-callback'?: () => void;
}

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: TurnstileRenderOptions) => string | undefined;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

let loading: Promise<void> | null = null;

/** 스크립트는 처음 필요할 때 한 번만 넣는다. 실패하면 다음 확인 때 다시 시도한다 */
function loadTurnstile(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (loading) return loading;
  const script = document.createElement('script');
  script.src = TURNSTILE_SCRIPT;
  script.async = true;
  loading = new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('turnstile load timeout')), LOAD_TIMEOUT_MS);
    script.onload = () => {
      clearTimeout(timer);
      if (window.turnstile) resolve();
      else reject(new Error('turnstile missing'));
    };
    script.onerror = () => {
      clearTimeout(timer);
      reject(new Error('turnstile load failed'));
    };
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    loading = null;
    script.remove();
    throw error;
  });
  return loading;
}

/**
 * 모든 화면 위에 한 번만 둔다 (auth#44).
 * 1) 평소: 보이지 않는 자리에서 위젯을 돌린다. 대부분 체크 없이 바로 통과하고, 화면에는 아무것도 뜨지 않는다.
 * 2) Cloudflare가 체크가 필요하다고 하면: 그 위젯을 지우고 확인 창 안에서 다시 돌려 체크박스를 보여 준다.
 */
export function BotCheckHost() {
  const open = useBotCheck((state) => state.open);
  const needsInteraction = useBotCheck((state) => state.needsInteraction);
  const checkboxShown = useBotCheck((state) => state.checkboxShown);
  const hiddenRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    let closed = false;
    let widgetId: string | undefined;
    const unavailable = () => {
      if (!closed) settleBotCheck({ error: botCheckUnavailable() });
    };

    loadTurnstile().then(() => {
      const container = needsInteraction ? widgetRef.current : hiddenRef.current;
      if (closed || !container || !window.turnstile) return;
      try {
        widgetId = window.turnstile.render(container, {
          sitekey: turnstileSiteKey(),
          appearance: needsInteraction ? 'always' : 'interaction-only',
          callback: (token) => {
            if (!closed) settleBotCheck({ token });
          },
          'error-callback': unavailable,
          'timeout-callback': unavailable,
          // 확인 중에 토큰이 만료되면 위젯을 다시 돌린다
          'expired-callback': () => window.turnstile?.reset(widgetId),
          // 보이지 않는 위젯: 체크가 필요하면 창을 연다 / 창 안 위젯: 체크박스가 그려지면 '불러오는 중'을 내린다
          'before-interactive-callback': () => {
            if (closed) return;
            if (needsInteraction) markCheckboxShown();
            else showBotCheckDialog();
          },
        });
      } catch {
        unavailable();
      }
    }, unavailable);

    return () => {
      closed = true;
      if (widgetId) window.turnstile?.remove(widgetId);
    };
  }, [open, needsInteraction]);

  return (
    <>
      {open && !needsInteraction && <div ref={hiddenRef} className={styles.hidden} aria-hidden="true" data-testid="bot-check-hidden" />}
      <BotCheckDialog
        open={open && needsInteraction}
        onClose={() => settleBotCheck({ error: botCheckCancelled() })}
        widgetRef={widgetRef}
        loading={!checkboxShown}
      />
    </>
  );
}
