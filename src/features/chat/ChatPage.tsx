import { useQuery } from '@tanstack/react-query';
import { Fragment, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { returnState } from '@/app/returnPath';
import type { Message, Persona } from '@/app/api/contract';
import { notify } from '@/app/notice';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { Button } from '@/components/atoms/Button';
import { Chip } from '@/components/atoms/Chip';
import { CharacterOrb } from '@/components/atoms/CharacterOrb';
import { ChatBubble } from '@/components/molecules/ChatBubble';
import { StateView } from '@/components/molecules/StateView';
import { AiPersonaSettingsCard } from '@/components/organisms/AiPersonaSettingsCard';
import { CHAT_DISCLAIMER } from '@/components/organisms/ChatComposer';
import { QuotaBanner } from '@/components/organisms/QuotaBanner';
import { catalogsQuery, personasQuery } from '@/features/persona/api';
import { PERSONA_SETUP_START_PATH, RECOMMEND_ENTRY_PATH } from '@/features/persona/entry';
import { isNotFound } from '@/features/shared/errors';
import { LoadError } from '@/features/shared/LoadError';
import { paidCallErrorMessage } from '@/features/shared/errors';
import { chatTextSchema, conditionsSchema } from '@/features/validation';
import { cx } from '@/lib/cx';
import {
  chatHistoryQuery,
  conversationQuery,
  memberChatHistoryQuery,
  memberConversationsQuery,
  quotaQuery,
  type AgentAlternative,
} from './api';
import { CONVERSATION_ENTRY, NEW_CONVERSATION, conversationPath, multiChatEnabled } from './conversationRoutes';
import { DeleteConversationDialog } from './DeleteConversationDialog';
import { startEditing } from '@/features/persona/setupStore';
import { ChatPrompt } from './ChatPrompt';
import { deriveConditions, MOOD_PRESETS, RERECOMMEND_PRESETS, RUNTIME_PRESETS, SITUATION_PRESETS } from './presets';
import { RecommendationList } from './RecommendationList';
import { useChatSession, visibleHistory, type ChatTurn } from './useChatSession';
import styles from './ChatPage.module.css';

const LIMIT_MESSAGE = '오늘 질문 횟수를 모두 사용했어요. 내일 다시 이용할 수 있어요.';
const FAILURE_MESSAGE = '잠시 문제가 생겼어요. 다시 시도해 주세요.';
/** Figma REC-003(3857:52464 · 6302:29547) 로딩 문구 */
const THINKING_MESSAGE = '조건에 맞는 작품을 고르고 있어요';
/** 이 거리 안이면 맨 아래를 보고 있는 것으로 보고 새 답변을 따라간다 */
const FOLLOW_DISTANCE_PX = 80;

interface ReplyProps {
  text?: string;
  /** 실패·처리 중처럼 결과가 아닌 답변은 text/secondary로 흐리게 보인다 */
  muted?: boolean;
  /** 답변 문장 바로 뒤에 붙는 표시 (생각 중 점 등) */
  trailing?: ReactNode;
  alert?: boolean;
  /** 추천을 고르는 중. 캐릭터 모션을 재생하고, 추천이 나오면 멈춘 캐릭터로 바뀐다(PD 리뷰 #132) */
  thinking?: boolean;
  children?: ReactNode;
}

/** AI 답변은 캐릭터, 본문, 추천 카드 순서로 표시한다. */
function Reply({ text, muted = false, trailing, alert = false, thinking: pending = false, children }: ReplyProps) {
  return (
    <div className={cx(styles.reply, pending && styles.replyThinking)}>
      <CharacterOrb image={pending ? 'thinking' : 'chat'} className={styles.replyAvatar} />
      <div className={styles.replyBody}>
        {(text || trailing) && (
          <p className={cx(styles.replyText, muted && styles.muted)} role={alert ? 'alert' : undefined}>
            {text}
            {trailing}
          </p>
        )}
        {children}
      </div>
    </div>
  );
}

function UserTurn({ text }: { text: string }) {
  return (
    <div className={styles.userTurn}>
      <ChatBubble text={text} />
    </div>
  );
}

const thinking = (
  <span role="status" aria-label="답변을 만드는 중" className={styles.thinking}>
    <span aria-hidden="true" />
    <span aria-hidden="true" />
    <span aria-hidden="true" />
  </span>
);

function HistoryMessage({ message }: { message: Message }) {
  if (message.role === 'USER') return <UserTurn text={message.text} />;
  // 처리 중이거나 실패한 답변의 부분 글자는 완료된 답변처럼 보여주지 않는다
  if (message.status === 'PROCESSING') return <Reply text={THINKING_MESSAGE} thinking trailing={thinking} />;
  if (message.status === 'FAILED') return <Reply text="답변을 받지 못했어요." muted />;
  return <Reply text={message.text}>{message.recommendation && <RecommendationList recommendation={message.recommendation} />}</Reply>;
}

interface TurnViewProps {
  turn: ChatTurn;
  /** 오늘 질문 횟수를 다 써서 다시 시도할 수 없다 */
  exhausted: boolean;
  /** 횟수 소진 안내를 다시 시도 버튼 아래에 보인다 (회원) */
  showLimitCaption: boolean;
  busy: boolean;
  onRetry: () => void;
  onResync: () => void;
}

function TurnView({ turn, exhausted, showLimitCaption, busy, onRetry, onResync }: TurnViewProps) {
  return (
    <>
      <UserTurn text={turn.userText} />
      {turn.status === 'streaming' && !turn.text && <Reply text={THINKING_MESSAGE} thinking trailing={thinking} />}
      {(turn.text || turn.recommendation) && (
        <Reply text={turn.text}>{turn.recommendation && <RecommendationList recommendation={turn.recommendation} />}</Reply>
      )}
      {turn.status === 'failed' && (
        <Reply text={paidCallErrorMessage(turn.failure?.code) ?? FAILURE_MESSAGE} muted alert>
          <div className={styles.replyActions}>
            <Button variant="tertiary" leadingIcon="refresh" disabled={busy || exhausted} onClick={onRetry}>
              다시 시도
            </Button>
            {turn.failure?.quotaCharged && paidCallErrorMessage(turn.failure.code) && (
              <p className={styles.caption}>이미 차감된 질문 횟수는 돌아오지 않아요.</p>
            )}
            {!exhausted && <p className={styles.caption}>다시 보낸 질문이 접수되면 1회가 차감돼요.</p>}
            {exhausted && showLimitCaption && <p className={styles.caption}>{LIMIT_MESSAGE}</p>}
          </div>
        </Reply>
      )}
      {turn.status === 'unknown' && (
        <Reply text="답변 상태를 확인하지 못했어요." muted alert>
          <div className={styles.replyActions}>
            <Button variant="tertiary" leadingIcon="refresh" disabled={busy} onClick={onResync}>
              대화 다시 불러오기
            </Button>
          </div>
        </Reply>
      )}
    </>
  );
}

/** Figma REC-001(6945:21361) 관심사 칩과 안내의 번개 표시(Leading=Logo 18, 색 brand/on-soft) */
const agentMark = (
  <svg className={styles.agentMark} width={18} height={18} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <path d="M17.5 3.21289L11.9036 10.3017H15.0731L10.1246 16.787H2.5L7.98173 9.92771H4.78239L9.85548 3.21289H17.5Z" />
  </svg>
);
const AGENT_HINT = '유레카에서 추천하는 키워드들로 관심 있는 작품들을 추천받으실 수 있어요!';

function ChatRoom({
  persona,
  conversationId,
  roomKey,
  agentAlternatives,
}: {
  persona: Persona;
  conversationId?: string | null;
  roomKey?: string;
  agentAlternatives?: AgentAlternative[];
}) {
  const navigate = useNavigate();
  const { pathname, state: routeState, key: routeKey } = useLocation();
  const status = useSessionStatus();
  const [draft, setDraft] = useState('');
  const handledPrompt = useRef<string>();
  const [filters, setFilters] = useState<string[]>([]);
  const [welcomeFiltersOpen, setWelcomeFiltersOpen] = useState(false);
  const [inputError, setInputError] = useState<string | undefined>();
  const [deleting, setDeleting] = useState(false);
  const [bannerClosed, setBannerClosed] = useState(false);
  const multi = conversationId !== undefined;
  const history = useQuery(multi ? memberChatHistoryQuery(conversationId) : chatHistoryQuery(persona.personaId));
  const quota = useQuery(quotaQuery);
  const catalogs = useQuery(catalogsQuery);
  const { turns, sending, limitReached, send, retry, resync, clear } = useChatSession({
    personaId: persona.personaId,
    conversationId,
    onConversation: (id) => void navigate(conversationPath(id), { replace: true, state: { chatRoomKey: roomKey } }),
    onRejected: setDraft,
  });

  const messages = visibleHistory(history.data ?? [], turns);
  const lastTurn = turns.at(-1);
  const lastHistory = messages.at(-1);
  const serverBusy = lastHistory?.status === 'PROCESSING';
  const busy = sending || serverBusy;

  const logRef = useRef<HTMLDivElement>(null);
  const followRef = useRef(true);
  const inputAreaRef = useRef<HTMLDivElement>(null);
  /** 첫 질문을 큰 입력창에서 보내면 하단 입력창으로 바뀐다. 그때 포커스를 새 입력창으로 넘기기 위한 표시 */
  const refocusRef = useRef(false);
  useEffect(() => {
    if (followRef.current && logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages.length, turns.length, lastTurn?.text, lastTurn?.recommendation, lastTurn?.status]);

  const lastScrollTopRef = useRef(0);
  const trackScroll = () => {
    const log = logRef.current;
    if (!log) return;
    const movedUp = log.scrollTop < lastScrollTopRef.current;
    const atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < FOLLOW_DISTANCE_PX;
    // 내용이 늘어나는 동안 도착한 스크롤 이벤트로 따라가기가 풀리지 않게 위로 올렸을 때만 멈춘다
    if (atEnd) followRef.current = true;
    else if (movedUp) followRef.current = false;
    lastScrollTopRef.current = log.scrollTop;
  };

  const startTurn = useCallback(
    (input: Parameters<typeof send>[0]) => {
      followRef.current = true;
      send(input);
    },
    [send],
  );

  const exhausted = limitReached || quota.data?.remaining === 0;
  const member = status === 'member';
  // 다른 관심사 버튼(ureka-docs#213): Agent의 첫 추천 바로 아래에 두고, 대화를 이어 가도 그 자리에 남긴다.
  // Agent 대화에는 회원의 질문 없이 첫 추천 답변이 먼저 온다. chat은 추천이 실패하면 답변을 저장하지 않으므로,
  // 메시지를 다 불러온 뒤에 후보가 있는데 메시지가 없거나 첫 메시지가 회원의 말이면 첫 추천이 실패한 것이다(#145 리뷰).
  // 불러오는 중이거나 불러오지 못한 상태는 메시지가 없는 대화로 보지 않는다
  const hasAlternatives = Boolean(agentAlternatives?.length);
  const agentFirstFailed = hasAlternatives && history.data !== undefined && (messages.length === 0 || messages[0].role === 'USER');
  const firstReply = hasAlternatives && !agentFirstFailed ? messages[0] : undefined;
  const showAgentAlternatives =
    (agentFirstFailed || (firstReply !== undefined && firstReply.status !== 'PROCESSING')) &&
    !exhausted &&
    (quota.data?.remaining ?? 0) > 0;
  /** 첫 추천이 가장 최근 답변이면 그 줄의 ‘다른 3개 보기’ 말고는 다시 추천 버튼을 두지 않는다 */
  const firstReplyIsLatest = showAgentAlternatives && turns.length === 0 && messages.length === (agentFirstFailed ? 0 : 1);
  /** 첫 추천이 0편이거나 실패했으면 입력창 위에 안내한다. 버튼을 누르거나 질문을 보내면(새로고침 뒤에도) 없앤다 */
  const showAgentHint =
    firstReplyIsLatest && (agentFirstFailed || firstReply?.status === 'FAILED' || !firstReply?.recommendation?.items.length);

  const hasConversation = messages.length > 0 || turns.length > 0 || agentFirstFailed;
  const welcome = history.data?.length === 0 && turns.length === 0 && !agentFirstFailed;
  const firstScreen = !hasConversation;

  const submit = useCallback(
    (value: string) => {
      const parsed = chatTextSchema.safeParse(value);
      if (!parsed.success) {
        setInputError(parsed.error.issues[0].message);
        return false;
      }
      const conditions = deriveConditions(parsed.data, catalogs.data);
      const validated = conditionsSchema.safeParse(conditions ?? {});
      if (!validated.success) {
        setInputError(validated.error.issues[0].message);
        return false;
      }
      setInputError(undefined);
      setDraft('');
      setFilters([]);
      setWelcomeFiltersOpen(false);
      if (firstScreen && document.activeElement instanceof HTMLElement && document.activeElement.closest('form')) refocusRef.current = true;
      startTurn({ text: parsed.data, conditions });
      return true;
    },
    [catalogs.data, firstScreen, startTurn],
  );

  useEffect(() => {
    const prompt = routeState?.recommendationPrompt;
    if (typeof prompt !== 'string' || history.isPending || history.isError || quota.isPending || catalogs.isPending) return;
    if (handledPrompt.current === routeKey) return;

    const timer = window.setTimeout(() => {
      handledPrompt.current = routeKey;
      void navigate(pathname, { replace: true, state: multi ? { chatRoomKey: roomKey } : null });
      if (busy || exhausted) {
        setDraft(prompt);
        return;
      }
      submit(prompt);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [
    routeState,
    routeKey,
    pathname,
    multi,
    roomKey,
    history.isPending,
    history.isError,
    quota.isPending,
    catalogs.isPending,
    busy,
    exhausted,
    navigate,
    submit,
  ]);

  const changeDraft = (value: string) => {
    setInputError(undefined);
    setDraft(value);
  };

  const alternativesRow = (
    <div className={styles.chipRow} role="group" aria-label="다른 관심사">
      {agentAlternatives?.map((alternative) => (
        <Chip
          key={alternative.index}
          size="s"
          className={styles.agentChip}
          disabled={busy}
          onClick={() => startTurn({ text: alternative.name, agentAlternativeIndex: alternative.index })}
        >
          {agentMark}
          {alternative.name}
        </Chip>
      ))}
      <Chip size="s" disabled={busy} onClick={() => startTurn({ text: RERECOMMEND_PRESETS[0] })}>
        {RERECOMMEND_PRESETS[0]}
      </Chip>
    </div>
  );

  const latestHasCards =
    !busy &&
    (lastTurn
      ? lastTurn.status === 'done' && Boolean(lastTurn.recommendation?.items.length)
      : Boolean(lastHistory?.status === 'COMPLETED' && lastHistory.recommendation?.items.length));

  useEffect(() => {
    if (firstScreen || !refocusRef.current) return;
    refocusRef.current = false;
    inputAreaRef.current?.querySelector('input')?.focus();
  }, [firstScreen]);
  // 회원은 실패한 답변 아래에 소진 안내가 붙으면 배너를 겹쳐 띄우지 않는다 (Figma REC-004 실패-재시도 0회)
  const limitInline = member && lastTurn?.status === 'failed';
  const showBanner = exhausted && !bannerClosed && !limitInline;

  const quotaLow = quota.data !== undefined && quota.data.remaining <= 1;

  const preferences = persona.type === 'CUSTOM' ? persona.preferences : undefined;
  const preferenceRows = catalogs.data &&
    preferences && [
      {
        label: '구독 중인 OTT',
        tags: catalogs.data.otts
          .filter(({ ottProviderId }) => preferences.ottProviderIds.includes(ottProviderId))
          .map(({ label }) => label),
      },
      {
        label: '좋아하는 장르',
        tags: catalogs.data.genres.filter(({ id }) => preferences.genreIds.includes(id)).map(({ label }) => label),
      },
      // PD 리뷰(#102): 온보딩 3단계가 국가로 바뀌어 선호 국가를 보여 준다. chat이 저장을 켜기 전에는 비어 있다(#157)
      {
        label: '선호하는 국가',
        tags: (catalogs.data.countries ?? []).filter(({ code }) => preferences.countryCodes?.includes(code)).map(({ label }) => label),
      },
    ];
  function editPreferences() {
    startEditing(persona);
    void navigate(PERSONA_SETUP_START_PATH, { state: multi ? { returnConversationId: conversationId ?? 'new' } : undefined });
  }
  function toggleFilter(label: string) {
    setInputError(undefined);
    setFilters((current) => {
      if (current.includes(label)) return current.filter((item) => item !== label);
      const runtime = RUNTIME_PRESETS.some((item) => item.label === label);
      const remaining = runtime ? current.filter((value) => !RUNTIME_PRESETS.some((item) => item.label === value)) : current;
      return [...remaining, label];
    });
  }
  const prompt = (
    <ChatPrompt
      firstScreen={firstScreen}
      value={draft}
      onChange={changeDraft}
      selected={filters}
      onToggle={toggleFilter}
      onReset={() => {
        setFilters([]);
        setInputError(undefined);
      }}
      situations={SITUATION_PRESETS}
      moods={MOOD_PRESETS.map(({ label }) => label)}
      showOptions={persona.type === 'CUSTOM'}
      disabled={exhausted}
      sending={busy}
      error={inputError}
      // 시안(4778:18997) 말풍선처럼 고른 조건과 입력을 글자로만 이어 보낸다
      onSubmit={() => submit([...filters, draft.trim()].filter(Boolean).join('  '))}
      onFilterOpenChange={firstScreen ? setWelcomeFiltersOpen : undefined}
    />
  );

  return (
    <div className={cx(styles.room, firstScreen && styles.firstScreen)}>
      {firstScreen && <div className={styles.welcomeGlow} aria-hidden="true" />}
      <header className={styles.header}>
        {/* Figma 화면에는 제목이 없다. 화면 읽기 프로그램과 페이지 구조를 위해 제목은 남기고 숨긴다 */}
        <h1 className={styles.srOnly}>{persona.name}</h1>
        {/* #106: 새로운 대화·다시 설정·채팅 삭제는 사이드바로 옮겼다. 대화 목록 메뉴가 없는 단일 대화 모드에서만 삭제를 남긴다 */}
        {!multi && hasConversation && (
          <Button variant="ghost" size="s" leadingIcon="trash" disabled={busy} onClick={() => setDeleting(true)}>
            대화 삭제
          </Button>
        )}
      </header>
      <div ref={logRef} className={styles.log} role="log" aria-label="대화" tabIndex={0} onScroll={trackScroll}>
        {history.isPending && <StateView kind="loading" />}
        {history.isError && <LoadError error={history.error} onRetry={() => void history.refetch()} />}
        {welcome && (
          <section className={styles.welcome} aria-label="추천 대화 시작">
            <h2 className={styles.welcomeHeading}>오늘 볼 한 편, 같이 골라요</h2>
            {prompt}
            {(!welcomeFiltersOpen || exhausted) && preferenceRows && (
              <AiPersonaSettingsCard rows={preferenceRows} onReset={editPreferences} layout="summary" />
            )}
            {catalogs.isError && <LoadError error={catalogs.error} onRetry={() => void catalogs.refetch()} />}
          </section>
        )}
        {!welcome && (
          <div className={styles.thread}>
            {/* 첫 추천이 실패해 저장된 답변이 없으면 대화 맨 위에 실패 답변과 버튼 줄을 둔다 */}
            {agentFirstFailed && <Reply text="답변을 받지 못했어요." muted />}
            {agentFirstFailed && showAgentAlternatives && alternativesRow}
            {messages.map((message, index) => (
              <Fragment key={message.messageId}>
                <HistoryMessage message={message} />
                {index === 0 && firstReply && showAgentAlternatives && alternativesRow}
              </Fragment>
            ))}
            {turns.map((turn) => (
              <TurnView
                key={turn.id}
                turn={turn}
                exhausted={exhausted}
                showLimitCaption={member}
                busy={busy}
                onRetry={() => retry(turn.id)}
                onResync={() => void resync()}
              />
            ))}
            {latestHasCards && !exhausted && !firstReplyIsLatest && (
              <div className={styles.chipRow} role="group" aria-label="재추천">
                {RERECOMMEND_PRESETS.map((label) => (
                  <Chip key={label} size="s" onClick={() => startTurn({ text: label })}>
                    {label}
                  </Chip>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <footer className={styles.footer}>
        {!firstScreen && quota.data && (
          <p className={cx(styles.quota, showBanner && styles.quotaWithBanner)}>
            남은 질문 <strong className={cx(quotaLow && styles.quotaLow)}>{quota.data.remaining}</strong>
            <span className={styles.quotaTotal}> / {quota.data.limit}회</span>
          </p>
        )}
        {showBanner &&
          (member ? (
            <QuotaBanner title={LIMIT_MESSAGE} description="" actionLabel="" />
          ) : (
            <QuotaBanner
              description="로그인하면 계속 질문할 수 있어요"
              actionLabel="로그인"
              onAction={() => navigate('/login', { state: returnState(pathname) })}
              onClose={() => setBannerClosed(true)}
            />
          ))}
        {!firstScreen && showAgentHint && (
          <p className={styles.agentHint}>
            {agentMark}
            {AGENT_HINT}
          </p>
        )}
        {!firstScreen && (
          <div ref={inputAreaRef} className={styles.inputArea}>
            {prompt}
            <p className={styles.disclaimer}>{CHAT_DISCLAIMER}</p>
          </div>
        )}
      </footer>
      <DeleteConversationDialog
        personaId={persona.personaId}
        conversationId={conversationId ?? undefined}
        open={deleting}
        onClose={() => setDeleting(false)}
        onDeleted={multi ? () => void navigate(CONVERSATION_ENTRY, { replace: true }) : clear}
      />
    </div>
  );
}

function LoginRedirect() {
  useEffect(() => notify('로그인하면 나만의 AI 페르소나와 대화할 수 있어요.'), []);
  // 들어온 채팅 주소로 돌아가지 않는다. 시스템 페르소나 주소면 회원이 쓸 수 없는 화면으로 돌아가기 때문이다.
  // 추천 진입으로 돌려 회원 규칙(커스텀 있으면 그 채팅, 없으면 만들기)을 따르게 한다
  return <Navigate to="/login" replace state={returnState(RECOMMEND_ENTRY_PATH)} />;
}

export function ChatPage() {
  const { personaId = '' } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const status = useSessionStatus();
  const personas = useQuery({ ...personasQuery, enabled: status === 'member' });

  // 비회원 AI 추천은 1차 범위에서 뺐다(#54 합의). 시스템 페르소나 주소로 직접 와도 로그인으로 보낸다
  if (status !== 'member') return <LoginRedirect />;
  if (multiChatEnabled()) return <Navigate to={CONVERSATION_ENTRY} replace state={state} />;
  if (personas.isPending) return <StateView kind="loading" />;
  if (personas.isError) return <LoadError error={personas.error} onRetry={() => void personas.refetch()} />;

  const { systemPersonas, customPersona } = personas.data;
  const persona = [...systemPersonas, ...(customPersona ? [customPersona] : [])].find((item) => item.personaId === personaId);
  if (persona) return <ChatRoom key={persona.personaId} persona={persona} />;
  return (
    <StateView
      kind="empty"
      title="페르소나를 찾을 수 없어요"
      actionLabel="내 AI 페르소나로 가기"
      onAction={() => navigate(RECOMMEND_ENTRY_PATH)}
    />
  );
}

export function MultiChatPage() {
  const { conversationId } = useParams();
  const { state, key } = useLocation();
  const status = useSessionStatus();
  const member = status === 'member';
  const enabled = member && multiChatEnabled();
  const personas = useQuery({ ...personasQuery, enabled });
  const list = useQuery({ ...memberConversationsQuery(), enabled: enabled && !conversationId });
  const selected = conversationId && conversationId !== 'new' ? conversationId : null;
  const detail = useQuery({ ...conversationQuery(selected ?? ''), enabled: enabled && selected !== null });

  if (!member) return <LoginRedirect />;
  if (!multiChatEnabled()) return <Navigate to={RECOMMEND_ENTRY_PATH} replace state={state} />;
  if (personas.isPending) return <StateView kind="loading" />;
  if (personas.isError) return <LoadError error={personas.error} onRetry={() => void personas.refetch()} />;
  const persona = personas.data.customPersona;
  if (!persona) return <Navigate to={PERSONA_SETUP_START_PATH} replace state={state} />;

  if (!conversationId) {
    if (list.isPending) return <StateView kind="loading" />;
    if (list.isError) return <LoadError error={list.error} onRetry={() => void list.refetch()} />;
    const first = list.data.items.find(({ conversationId: id }) => id !== state?.missingConversationId);
    return <Navigate to={first ? conversationPath(first.conversationId) : NEW_CONVERSATION} replace state={state} />;
  }

  // 새 대화를 접수한 직후 주소를 바꿔도 진행 중인 SSE와 입력 상태를 유지한다.
  const roomKey = typeof state?.chatRoomKey === 'string' ? state.chatRoomKey : (selected ?? key);
  if (selected && detail.isError) {
    if (isNotFound(detail.error)) return <Navigate to={CONVERSATION_ENTRY} replace state={{ missingConversationId: selected }} />;
    return <LoadError error={detail.error} onRetry={() => void detail.refetch()} />;
  }
  if (selected && detail.isPending && !state?.chatRoomKey) return <StateView kind="loading" />;
  return (
    <ChatRoom
      key={roomKey}
      persona={persona}
      conversationId={selected}
      roomKey={roomKey}
      agentAlternatives={detail.data?.agentAlternatives}
    />
  );
}
