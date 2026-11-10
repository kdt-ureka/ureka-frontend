import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { returnState } from '@/app/returnPath';
import type { Message, Persona } from '@/app/api/contract';
import { notify } from '@/app/notice';
import { useSessionStatus } from '@/app/sessionBootstrap';
import { Button } from '@/components/atoms/Button';
import { Chip } from '@/components/atoms/Chip';
import { CharacterOrb } from '@/components/atoms/CharacterOrb';
import { Spinner } from '@/components/atoms/Spinner';
import { Character } from '@/components/molecules/Character';
import { ChatBubble } from '@/components/molecules/ChatBubble';
import { StateView } from '@/components/molecules/StateView';
import { ChatComposer } from '@/components/organisms/ChatComposer';
import { catalogsQuery, personasQuery } from '@/features/persona/api';
import { meQuery } from '@/features/auth/api';
import { LoadError } from '@/features/shared/LoadError';
import forms from '@/features/shared/forms.module.css';
import { chatTextSchema, conditionsSchema } from '@/features/validation';
import { chatHistoryQuery, quotaQuery } from './api';
import { DeleteConversationDialog } from './DeleteConversationDialog';
import { PresetPanel } from './PresetPanel';
import { greeting } from './greeting';
import { deriveConditions, pickPhrase, RERECOMMEND_PRESETS } from './presets';
import { RecommendationList } from './RecommendationList';
import { useChatSession, visibleHistory, type ChatTurn } from './useChatSession';
import styles from './ChatPage.module.css';

const PLACEHOLDER = '직접 말해도 돼요. 예) 퇴근하고 머리 안 쓰고 볼 거';
const LIMIT_MESSAGE = '오늘 질문 횟수를 모두 사용했어요. 내일 다시 이용할 수 있어요.';
const FAILURE_MESSAGE = '잠시 문제가 생겼어요. 다시 시도해 주세요.';
/** 이 거리 안이면 맨 아래를 보고 있는 것으로 보고 새 답변을 따라간다 */
const FOLLOW_DISTANCE_PX = 80;
const START_PRESETS = [
  { label: '🍚 밥 먹으면서', value: '밥 먹으면서' },
  { label: '🌙 자기 전에', value: '자기 전에' },
  { label: '🎬 영화 한 편', value: '영화 한 편' },
  { label: '🚂 주말 정주행', value: '주말 정주행' },
  { label: '👫 같이 볼 거', value: '같이 볼 거' },
  { label: '🎲 아무거나', value: '아무거나' },
] as const;
const START_VALUES = START_PRESETS.map(({ value }) => value);

function HistoryMessage({ message }: { message: Message }) {
  if (message.role === 'USER') return <ChatBubble text={message.text} />;
  // 처리 중이거나 실패한 답변의 부분 글자는 완료된 답변처럼 보여주지 않는다
  if (message.status === 'PROCESSING') return <p className={forms.hint}>답변을 만드는 중이에요.</p>;
  if (message.status === 'FAILED') return <p className={forms.hint}>답변을 받지 못했어요.</p>;
  return (
    <>
      {message.text && <Character message={message.text} />}
      {message.recommendation && <RecommendationList recommendation={message.recommendation} />}
    </>
  );
}

interface TurnViewProps {
  turn: ChatTurn;
  canRetry: boolean;
  busy: boolean;
  onRetry: () => void;
  onResync: () => void;
}

function TurnView({ turn, canRetry, busy, onRetry, onResync }: TurnViewProps) {
  return (
    <>
      <ChatBubble text={turn.userText} />
      {turn.status === 'streaming' && !turn.text && <Spinner label="답변을 만드는 중" />}
      {turn.text && <Character message={turn.text} />}
      {turn.recommendation && <RecommendationList recommendation={turn.recommendation} />}
      {turn.status === 'failed' && (
        <div className={styles.notice} role="alert">
          <p className={forms.formError}>{FAILURE_MESSAGE}</p>
          {canRetry && (
            <>
              <p className={forms.hint}>다시 시도하면 질문 1회가 차감돼요.</p>
              <div className={forms.actions}>
                <Button variant="secondary" size="s" disabled={busy} onClick={onRetry}>
                  다시 시도
                </Button>
              </div>
            </>
          )}
        </div>
      )}
      {turn.status === 'unknown' && (
        <div className={styles.notice} role="alert">
          <p className={forms.formError}>답변 상태를 확인하지 못했어요.</p>
          <div className={forms.actions}>
            <Button variant="secondary" size="s" disabled={busy} onClick={onResync}>
              대화 다시 불러오기
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

function ChatRoom({ persona }: { persona: Persona }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const status = useSessionStatus();
  const [draft, setDraft] = useState('');
  const [inputError, setInputError] = useState<string | undefined>();
  const [deleting, setDeleting] = useState(false);
  const history = useQuery(chatHistoryQuery(persona.personaId));
  const quota = useQuery(quotaQuery);
  const catalogs = useQuery(catalogsQuery);
  const me = useQuery({ ...meQuery, enabled: status === 'member' });
  const { turns, sending, limitReached, send, retry, resync, clear } = useChatSession({
    personaId: persona.personaId,
    onRejected: setDraft,
  });

  const messages = visibleHistory(history.data ?? [], turns);
  const lastTurn = turns.at(-1);
  const lastHistory = messages.at(-1);
  const serverBusy = lastHistory?.status === 'PROCESSING';
  const busy = sending || serverBusy;

  const logRef = useRef<HTMLDivElement>(null);
  const followRef = useRef(true);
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

  const startTurn = (input: Parameters<typeof send>[0]) => {
    followRef.current = true;
    send(input);
  };

  const exhausted = limitReached || quota.data?.remaining === 0;

  const submit = (value: string) => {
    const parsed = chatTextSchema.safeParse(value);
    if (!parsed.success) {
      setInputError(parsed.error.issues[0].message);
      return;
    }
    const conditions = deriveConditions(parsed.data, catalogs.data);
    const validated = conditionsSchema.safeParse(conditions ?? {});
    if (!validated.success) {
      setInputError(validated.error.issues[0].message);
      return;
    }
    setInputError(undefined);
    setDraft('');
    startTurn({ text: parsed.data, conditions });
  };

  const latestHasCards =
    !busy &&
    (lastTurn
      ? lastTurn.status === 'done' && Boolean(lastTurn.recommendation?.items.length)
      : Boolean(lastHistory?.status === 'COMPLETED' && lastHistory.recommendation?.items.length));
  const hasConversation = messages.length > 0 || turns.length > 0;
  const showPresetPanel = !hasConversation && !exhausted && (persona.type === 'CUSTOM' || Boolean(draft.trim()));

  return (
    <div className={styles.room}>
      <header className={styles.header}>
        <h1 className={styles.title}>{persona.name}</h1>
        <div className={styles.headerActions}>
          {quota.data && (
            <span className={styles.quota}>
              <span>남은 질문</span> <span>{`${quota.data.remaining}/${quota.data.limit}`}</span>
            </span>
          )}
          {hasConversation && (
            <Button variant="ghost" size="s" disabled={busy} onClick={() => setDeleting(true)}>
              대화 삭제
            </Button>
          )}
        </div>
      </header>
      <div ref={logRef} className={styles.log} role="log" aria-label="대화" tabIndex={0} onScroll={trackScroll}>
        {history.isPending && <StateView kind="loading" />}
        {history.isError && <LoadError error={history.error} onRetry={() => void history.refetch()} />}
        {history.data?.length === 0 && turns.length === 0 && (
          <section className={styles.welcome} aria-label="추천 대화 시작">
            <CharacterOrb />
            <div>
              <p className={styles.welcomeLabel}>AI 페르소나</p>
              <h2>
                {me.data && <span className={styles.welcomeName}>{me.data.nickname} 님, </span>}
                {greeting(new Date().getHours())}
                <strong>지금 어떤 콘텐츠를 보고 싶으신가요?</strong>
              </h2>
              <p className={styles.welcomeSubhint}>지금 딱 맞는 콘텐츠를 최대 3개까지 골라드릴게요.</p>
              {persona.type !== 'CUSTOM' && (
                <div className={styles.startPresets} role="group" aria-label="추천 상황 선택">
                  {START_PRESETS.map(({ label, value }) => (
                    <Chip
                      key={value}
                      size="s"
                      state={draft.includes(value) ? 'selected' : 'default'}
                      onClick={() => setDraft(pickPhrase(draft, value, START_VALUES))}
                    >
                      {label}
                    </Chip>
                  ))}
                </div>
              )}
              <p className={styles.legacyHint}>{PLACEHOLDER}</p>
            </div>
          </section>
        )}
        {messages.map((message) => (
          <HistoryMessage key={message.messageId} message={message} />
        ))}
        {turns.map((turn) => (
          <TurnView
            key={turn.id}
            turn={turn}
            canRetry={!exhausted}
            busy={busy}
            onRetry={() => retry(turn.id)}
            onResync={() => void resync()}
          />
        ))}
        {latestHasCards && !exhausted && (
          <div className={forms.chips} role="group" aria-label="재추천">
            {RERECOMMEND_PRESETS.map((label) => (
              <Chip key={label} size="s" onClick={() => startTurn({ text: label })}>
                {label}
              </Chip>
            ))}
          </div>
        )}
      </div>
      <footer className={styles.footer}>
        {exhausted && (
          <div className={styles.notice}>
            <p className={forms.formError}>{LIMIT_MESSAGE}</p>
            {status !== 'member' && (
              <div className={forms.actions}>
                <p className={forms.hint}>로그인하면 계속 질문할 수 있어요</p>
                <Button variant="secondary" size="s" onClick={() => navigate('/login', { state: returnState(pathname) })}>
                  로그인
                </Button>
              </div>
            )}
          </div>
        )}
        {showPresetPanel && <PresetPanel value={draft} onChange={setDraft} />}
        <ChatComposer
          value={draft}
          placeholder={PLACEHOLDER}
          sending={busy}
          disabled={exhausted}
          error={inputError}
          onChange={(value) => {
            setInputError(undefined);
            setDraft(value);
          }}
          onSubmit={submit}
        />
      </footer>
      <DeleteConversationDialog personaId={persona.personaId} open={deleting} onClose={() => setDeleting(false)} onDeleted={clear} />
    </div>
  );
}

function LoginRedirect() {
  const { pathname } = useLocation();
  useEffect(() => notify('로그인하면 나만의 AI 페르소나와 대화할 수 있어요.'), []);
  return <Navigate to="/login" replace state={returnState(pathname)} />;
}

export function ChatPage() {
  const { personaId = '' } = useParams();
  const navigate = useNavigate();
  const status = useSessionStatus();
  const personas = useQuery(personasQuery);

  if (personas.isPending) return <StateView kind="loading" />;
  if (personas.isError) return <LoadError error={personas.error} onRetry={() => void personas.refetch()} />;

  const { systemPersonas, customPersona } = personas.data;
  const persona = [...systemPersonas, ...(customPersona ? [customPersona] : [])].find((item) => item.personaId === personaId);
  if (persona) return <ChatRoom key={persona.personaId} persona={persona} />;
  if (status !== 'member') return <LoginRedirect />;
  return <StateView kind="empty" title="페르소나를 찾을 수 없어요" actionLabel="페르소나 선택" onAction={() => navigate('/persona')} />;
}
