import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type CSSProperties, lazy, Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate, useRouteError } from 'react-router-dom';
import { useStore } from 'zustand';
import { Snackbar } from '@/components/molecules/Snackbar';
import { StateView } from '@/components/molecules/StateView';
import { Toast } from '@/components/molecules/Toast';
import { Sidebar, type SidebarPage } from '@/components/organisms/Sidebar';
import { AgentHost } from '@/features/agent/AgentHost';
import { useAgentJudgment } from '@/features/agent/useAgentJudgment';
import { useVisitRecorder } from '@/features/agent/useVisitRecorder';
import { claimVisit, releaseVisit } from '@/features/agent/visit';
import { meQuery } from '@/features/auth/api';
import { useLogout } from '@/features/auth/useLogout';
import { DeleteConversationDialog } from '@/features/chat/DeleteConversationDialog';
import { CONVERSATION_ENTRY, NEW_CONVERSATION, conversationPath, multiChatEnabled } from '@/features/chat/conversationRoutes';
import { conversationQuery, conversationsQuery, memberConversationsQuery, renameMemberConversation } from '@/features/chat/api';
import { personasQuery } from '@/features/persona/api';
import { PERSONA_SETUP_START_PATH, RECOMMEND_ENTRY_PATH } from '@/features/persona/entry';
import { startEditing } from '@/features/persona/setupStore';
import { errorMessage } from '@/features/shared/errors';
import { countChars } from '@/features/validation';
import { cx } from '@/lib/cx';
import { NoticeBanner } from './NoticeBanner';
import { noticeStore, notify } from './notice';
import { TermsChangeNotice } from './TermsChangeNotice';
import { returnState } from './returnPath';
import { useSessionStatus } from './sessionBootstrap';
import styles from './AppShell.module.css';

const NARROW = '(max-width: 767px)';
const NOTICE_MS = 4000;
const NO_PAGES: readonly SidebarPage[] = [];
const MEMBER_PAGES: readonly SidebarPage[] = ['mypage'];

const PAGE_PATHS: Partial<Record<SidebarPage, string>> = {
  home: '/',
  persona: RECOMMEND_ENTRY_PATH,
  shorts: '/discover',
  search: '/search',
  evaluation: '/evaluation',
  mypage: '/mypage',
};

function pageOf(pathname: string): SidebarPage {
  if (pathname.startsWith('/persona') || pathname.startsWith('/chat')) return 'persona';
  if (pathname.startsWith('/discover') || pathname === '/shorts') return 'shorts';
  if (pathname.startsWith('/search') || pathname.startsWith('/contents')) return 'search';
  if (pathname.startsWith('/evaluation')) return 'evaluation';
  if (pathname.startsWith('/mypage') || pathname === '/login' || pathname === '/signup') return 'mypage';
  return 'home';
}

function startsNarrow() {
  return typeof window.matchMedia === 'function' && window.matchMedia(NARROW).matches;
}

function NoticeHost() {
  const { message, toastType } = useStore(noticeStore);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => noticeStore.setState({ message: null, toastType: null }), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [message, toastType]);
  if (!message) return null;
  return (
    <div className={styles.notice}>
      {toastType ? (
        <Toast type={toastType} message={message} duration={0} showIcon={toastType !== 'success'} className={styles.noticeToast} />
      ) : (
        <Snackbar message={message} />
      )}
    </div>
  );
}

/** 주소창에 잘못된 값을 넣어도 앱 전체가 오류 화면으로 바뀌지 않게 한다 */
function decodePath(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

/** 개발 환경 전용 에이전트 미리보기 전환 버튼(#131). 배포 빌드에서는 null이라 코드가 빠진다 */
const AgentPreviewPanel = import.meta.env.DEV ? lazy(() => import('@/features/agent/devPreview')) : null;

export function AppShell() {
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  const [collapsed, setCollapsed] = useState(startsNarrow);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const status = useSessionStatus();
  const logout = useLogout();

  useEffect(() => {
    const applyStoredTheme = () => {
      document.documentElement.dataset.theme = window.localStorage.getItem('ureka-theme') === 'light' ? 'light' : 'dark';
    };
    applyStoredTheme();
    window.addEventListener('storage', applyStoredTheme);
    return () => window.removeEventListener('storage', applyStoredTheme);
  }, []);

  /** 좁은 화면에서는 메뉴가 내용을 덮으므로 이동하면 닫는다 */
  const go = (path: string) => {
    if (startsNarrow()) setCollapsed(true);
    void navigate(path);
  };

  const isMember = status === 'member';
  // 마이페이지는 회원 전용이라, 회원으로 확인되기 전에는 메뉴에서 뺀다
  const hiddenPages: readonly SidebarPage[] = isMember ? NO_PAGES : MEMBER_PAGES;
  const isOnboarding = pathname.startsWith('/persona/setup');
  const isAuth = ['/login', '/signup', '/find-id', '/reset-password'].includes(pathname);
  const me = useQuery({ ...meQuery, enabled: isMember });
  // 체류시간 Agent 방문 기록(#131). 7분은 회원으로 확인된 때부터 세고, 그 전 기록과 다른 회원의 기록은 버린다(#142)
  useVisitRecorder();
  const visitor = me.data?.userId;
  const [visitStartedAt, setVisitStartedAt] = useState<number | null>(null);
  useEffect(() => {
    if (status === 'member') {
      if (visitor !== undefined) setVisitStartedAt(claimVisit(visitor));
      return;
    }
    // 세션 복구 중(restoring)이나 확인 실패(unknown)에는 그대로 둔다. 새로고침 뒤 같은 회원이면 이어서 센다
    if (status === 'guest') {
      releaseVisit();
      setVisitStartedAt(null);
    }
  }, [status, visitor]);
  useAgentJudgment(isMember ? visitStartedAt : null);
  // 개발 환경 전용: ?agent=offer 처럼 붙이면 API 없이 에이전트 화면을 바로 띄운다(#131 PD 확인용). 배포 빌드에는 없다
  const agentPreview = import.meta.env.DEV ? new URLSearchParams(search).get('agent') : null;
  const multi = multiChatEnabled();
  const conversations = useQuery({ ...conversationsQuery, enabled: isMember && !multi });
  const memberConversations = useQuery({ ...memberConversationsQuery(), enabled: isMember && multi });
  const personas = useQuery({ ...personasQuery, enabled: isMember });
  const currentPage = pageOf(pathname);

  const known = [...(personas.data?.systemPersonas ?? []), ...(personas.data?.customPersona ? [personas.data.customPersona] : [])];
  // 삭제된 커스텀의 대화는 열 페르소나가 없으므로 목록에 올리지 않는다
  const recents = multi
    ? (memberConversations.data?.items ?? []).map(({ conversationId, title }) => ({ id: conversationId, title }))
    : (conversations.data?.items ?? []).flatMap((conversation) => {
        const persona = known.find((item) => item.personaId === conversation.personaId);
        return persona ? [{ id: persona.personaId, title: persona.name }] : [];
      });

  const chatPrefix = multi ? `${CONVERSATION_ENTRY}/` : '/chat/';
  const activeRecentId = pathname.startsWith(chatPrefix) ? decodePath(pathname.slice(chatPrefix.length)) : undefined;
  const customPersona = personas.data?.customPersona;

  const rename = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => renameMemberConversation(id, title),
    onMutate: ({ id, title }) => {
      // 목록 안에서 바로 고치므로 응답을 기다리는 동안 이전 제목이 다시 보이지 않게 한다
      queryClient.setQueryData(
        memberConversationsQuery().queryKey,
        (current) =>
          current && { ...current, items: current.items.map((item) => (item.conversationId === id ? { ...item, title } : item)) },
      );
    },
    onSuccess: ({ conversation }, { id }) => queryClient.setQueryData(conversationQuery(id).queryKey, conversation),
    onError: (error) => notify(errorMessage(error)),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: memberConversationsQuery().queryKey }),
  });

  /** 채팅방 이름 수정: 회원별_채팅_대화_계약 제목 규칙(NFC·양끝 공백 제거 후 1~60자, 줄바꿈·제어문자 없음) */
  const renameRecent = (id: string, value: string) => {
    const title = value.normalize('NFC').trim();
    const current = memberConversations.data?.items.find((item) => item.conversationId === id)?.title;
    if (!title || title === current) return;
    if (countChars(title) > 60 || /[\p{Cc}\u2028\u2029\uD800-\uDFFF]/u.test(title)) {
      notify('1~60자까지 입력할 수 있어요.');
      return;
    }
    rename.mutate({ id, title });
  };

  return (
    <div
      className={cx(styles.shell, isOnboarding && styles.onboardingShell, isAuth && styles.authShell)}
      // 사이드바를 뺀 본문 영역에 띄우는 창(채팅 삭제)이 쓰는 사이드바 폭
      style={{ '--shell-sidebar-width': isOnboarding || isAuth ? '0px' : collapsed ? '80px' : '264px' } as CSSProperties}
    >
      {!isOnboarding && !isAuth && (
        <Sidebar
          page={currentPage}
          hiddenPages={hiddenPages}
          collapsed={collapsed}
          account={isMember ? 'member' : status === 'guest' ? 'guest' : undefined}
          loginState={status === 'guest' ? returnState(pathname + search + hash) : undefined}
          recents={recents}
          activeRecentId={activeRecentId}
          recentsFailed={multi ? memberConversations.isError : conversations.isError || personas.isError}
          onRetryRecents={() => {
            if (multi) void memberConversations.refetch();
            else {
              void conversations.refetch();
              void personas.refetch();
            }
          }}
          profile={me.data ? { name: me.data.nickname, subtitle: me.data.username ?? me.data.email } : undefined}
          onNavigate={(page) => {
            const path = PAGE_PATHS[page];
            if (path) go(path);
          }}
          onToggle={() => setCollapsed((value) => !value)}
          onSelectRecent={(id) => go(multi ? conversationPath(id) : `/chat/${encodeURIComponent(id)}`)}
          onNewChat={isMember && multi ? () => go(NEW_CONVERSATION) : undefined}
          onRenameRecent={isMember && multi ? renameRecent : undefined}
          onDeleteRecent={isMember && multi ? setDeletingId : undefined}
          onResetPersona={
            isMember && customPersona
              ? () => {
                  startEditing(customPersona);
                  if (startsNarrow()) setCollapsed(true);
                  void navigate(PERSONA_SETUP_START_PATH, {
                    state: multi ? { returnConversationId: activeRecentId ?? 'new' } : undefined,
                  });
                }
              : undefined
          }
          onLogout={() => void logout()}
        />
      )}
      {!isOnboarding && !isAuth && !collapsed && (
        <button type="button" className={styles.scrim} aria-label="메뉴 닫기" onClick={() => setCollapsed(true)} />
      )}
      <main className={isOnboarding || isAuth ? styles.mainOnboarding : styles.main}>
        {/* 체류시간 Agent(#131): 판단 결과가 오면 회원이 보고 있는 화면에 바로 띄운다(팀 결정 12/11). 결과 화면이 main 위를 덮도록 맨 앞에 둔다 */}
        {(isMember || agentPreview !== null) && !isOnboarding && !isAuth && <AgentHost />}
        {AgentPreviewPanel && agentPreview !== null && (
          <Suspense fallback={null}>
            <AgentPreviewPanel initial={agentPreview} />
          </Suspense>
        )}
        <NoticeBanner />
        <Outlet />
      </main>
      {isMember && deletingId && (
        <DeleteConversationDialog
          key={deletingId}
          conversationId={deletingId}
          open
          onClose={() => setDeletingId(null)}
          onDeleted={() => {
            if (pathname === conversationPath(deletingId)) void navigate(CONVERSATION_ENTRY, { replace: true });
          }}
        />
      )}
      <NoticeHost />
      {isMember && <TermsChangeNotice />}
    </div>
  );
}

export function RouteError() {
  const error = useRouteError();
  if (import.meta.env.DEV) console.error(error);
  return <StateView kind="error" title="화면을 표시하지 못했어요" actionLabel="새로고침" onAction={() => window.location.reload()} />;
}

export function NotFound() {
  const navigate = useNavigate();
  return <StateView kind="empty" title="페이지를 찾을 수 없어요" actionLabel="홈으로" onAction={() => navigate('/')} />;
}
