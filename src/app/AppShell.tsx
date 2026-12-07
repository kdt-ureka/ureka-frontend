import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate, useRouteError } from 'react-router-dom';
import { useStore } from 'zustand';
import { Snackbar } from '@/components/molecules/Snackbar';
import { StateView } from '@/components/molecules/StateView';
import { Toast } from '@/components/molecules/Toast';
import { Sidebar, type SidebarPage } from '@/components/organisms/Sidebar';
import { meQuery } from '@/features/auth/api';
import { useLogout } from '@/features/auth/useLogout';
import { conversationsQuery } from '@/features/chat/api';
import { personasQuery } from '@/features/persona/api';
import { PERSONA_SETUP_START_PATH, RECOMMEND_ENTRY_PATH } from '@/features/persona/entry';
import { startEditing } from '@/features/persona/setupStore';
import { PersonaSettingsPopover } from '@/features/persona/PersonaSettingsPopover';
import { cx } from '@/lib/cx';
import { NoticeBanner } from './NoticeBanner';
import { noticeStore } from './notice';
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
  shorts: '/shorts',
  search: '/search',
  evaluation: '/evaluation',
  mypage: '/mypage',
};

function pageOf(pathname: string): SidebarPage {
  if (pathname.startsWith('/persona') || pathname.startsWith('/chat')) return 'persona';
  if (pathname.startsWith('/shorts')) return 'shorts';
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

export function AppShell() {
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  const [collapsed, setCollapsed] = useState(startsNarrow);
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
  const conversations = useQuery({ ...conversationsQuery, enabled: isMember });
  const personas = useQuery({ ...personasQuery, enabled: isMember });
  const currentPage = pageOf(pathname);
  const savedPreferences = personas.data?.customPersona?.preferences;

  const known = [...(personas.data?.systemPersonas ?? []), ...(personas.data?.customPersona ? [personas.data.customPersona] : [])];
  // 삭제된 커스텀의 대화는 열 페르소나가 없으므로 목록에 올리지 않는다
  const recents = (conversations.data?.items ?? []).flatMap((conversation) => {
    const persona = known.find((item) => item.personaId === conversation.personaId);
    return persona ? [{ id: persona.personaId, title: persona.name }] : [];
  });

  return (
    <div className={cx(styles.shell, isOnboarding && styles.onboardingShell, isAuth && styles.authShell)}>
      {!isOnboarding && !isAuth && (
        <Sidebar
          page={currentPage}
          hiddenPages={hiddenPages}
          collapsed={collapsed}
          account={isMember ? 'member' : status === 'guest' ? 'guest' : undefined}
          loginState={status === 'guest' ? returnState(pathname + search + hash) : undefined}
          recents={recents}
          activeRecentId={pathname.startsWith('/chat/') ? decodePath(pathname.slice('/chat/'.length)) : undefined}
          recentsFailed={conversations.isError || personas.isError}
          onRetryRecents={() => {
            void conversations.refetch();
            void personas.refetch();
          }}
          profile={me.data ? { name: me.data.nickname, subtitle: me.data.username ?? me.data.email } : undefined}
          personaSettings={
            isMember && currentPage === 'persona' && savedPreferences ? (
              <PersonaSettingsPopover
                key={pathname}
                compact={collapsed}
                preferences={savedPreferences}
                onManage={() => {
                  if (personas.data?.customPersona) startEditing(personas.data.customPersona);
                  go(PERSONA_SETUP_START_PATH);
                }}
              />
            ) : undefined
          }
          onNavigate={(page) => {
            const path = PAGE_PATHS[page];
            if (path) go(path);
          }}
          onToggle={() => setCollapsed((value) => !value)}
          onSelectRecent={(id) => go(`/chat/${encodeURIComponent(id)}`)}
          onLogout={() => void logout()}
        />
      )}
      {!isOnboarding && !isAuth && !collapsed && (
        <button type="button" className={styles.scrim} aria-label="메뉴 닫기" onClick={() => setCollapsed(true)} />
      )}
      <main className={isOnboarding || isAuth ? styles.mainOnboarding : styles.main}>
        <NoticeBanner />
        <Outlet />
      </main>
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
