import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type Message, type Persona, type RecommendationResult } from '@/app/api/contract';
import { sessionStore, signIn } from '@/app/api/session';
import { bootstrapStore } from '@/app/sessionBootstrap';
import { Dialog } from '@/components/organisms';
import { visibleHistory, type ChatTurn } from '@/features/chat/useChatSession';
import { setupStore } from '@/features/persona/setupStore';
import { contents } from '@/mocks/data';
import { mockState } from '@/mocks/state';
import { asMember, renderApp, server, setupAppServer } from './app-helpers';
import { accepted, fail, ok } from './http-helpers';

setupAppServer();

const CHAT_POST = '*/api/chat/v1/personas/:id/chat-requests';
const CHAT_PATH = '/chat/custom-1';
const PERSONA_POST = '*/api/chat/v1/personas';
const GENRES = ['genre-romance', 'genre-comedy', 'genre-thriller'];

const custom: Persona = {
  personaId: 'custom-1',
  type: 'CUSTOM',
  name: '나의 렉캉이',
  description: null,
  preferences: { genreIds: GENRES, ottProviderIds: [], eraIds: [] },
};

function member() {
  asMember();
  mockState.customPersonas['mock-user'] = structuredClone(custom);
}

const message = (over: Partial<Message>): Message => ({
  messageId: `m-${Math.random()}`,
  role: 'USER',
  text: '',
  status: 'COMPLETED',
  recommendation: null,
  createdAt: '2026-11-04T00:00:00+09:00',
  ...over,
});

function seedConversation(messages: Message[]) {
  mockState.conversations.push({
    conversationId: 'c1',
    personaId: 'custom-1',
    personaType: 'CUSTOM',
    lastMessageAt: null,
    updatedAt: '2026-11-04T00:00:00+09:00',
    owner: 'mock-user',
    messages,
  });
}

type User = ReturnType<typeof renderApp>['user'];
const composer = () => screen.findByRole('textbox', { name: '메시지' });
/** 입력창 위 '남은 질문 29 / 30회' (숫자만 굵게라 글자가 여러 요소로 나뉜다) */
const quotaText =
  (remaining: number, limit = 30) =>
  (_: string, element: Element | null) =>
    element?.tagName === 'P' && element.textContent === `남은 질문 ${remaining} / ${limit}회`;

async function send(user: User, text: string) {
  await user.type(await composer(), text);
  await user.click(screen.getByRole('button', { name: '보내기' }));
}

const failedRequest = (over: Record<string, unknown> = {}) => ({
  chatRequest: {
    chatRequestId: 'chatreq_1',
    status: 'FAILED',
    quotaCharged: true,
    error: { code: 'AI_TIMEOUT', message: '실패' },
    ...over,
  },
});

describe('화면으로 돌아왔을 때의 대화', () => {
  const renderChat = () => {
    signIn('mock-access-token');
    return renderApp(CHAT_PATH, { skipSessionRestore: true });
  };

  const refetchHistory = (queryClient: ReturnType<typeof renderApp>['queryClient']) =>
    act(() => queryClient.refetchQueries({ queryKey: ['chat-history', 'custom-1'] }));

  it('대화를 다시 읽어도 같은 턴이 두 번 보이지 않는다', async () => {
    member();
    const { user, queryClient } = renderChat();
    await send(user, '퇴근하고 볼 거');
    expect(await screen.findAllByRole('article')).toHaveLength(3);
    await refetchHistory(queryClient);
    await screen.findByText(quotaText(29));
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.getAllByText('퇴근하고 볼 거')).toHaveLength(1);
  });

  it('실패한 턴도 두 번 보이지 않는다', async () => {
    member();
    localStorage.setItem('ureka.mock.scenario', 'ai-timeout');
    const { user, queryClient } = renderChat();
    await send(user, '영화');
    await screen.findByText('잠시 문제가 생겼어요. 다시 시도해 주세요.');
    await refetchHistory(queryClient);
    expect(screen.getAllByText('영화')).toHaveLength(1);
    expect(screen.queryByText('답변을 받지 못했어요.')).not.toBeInTheDocument();
  });

  it('스트리밍 중에 대화를 다시 읽어도 사용자 말풍선은 하나다', async () => {
    member();
    localStorage.setItem('ureka.mock.chatDelayMs', '60');
    const { user, queryClient } = renderChat();
    await send(user, '스트리밍');
    await screen.findByText('요청하신 분위기에');
    await refetchHistory(queryClient);
    expect(screen.getAllByText('스트리밍')).toHaveLength(1);
  });

  it('처리 중인 답변은 끝날 때까지 다시 읽고 그동안 전송을 막는다', async () => {
    member();
    const answer = message({ role: 'ASSISTANT', status: 'PROCESSING' });
    seedConversation([message({ text: '이전 질문' }), answer]);
    const { user } = renderChat();
    expect(await screen.findByText('조건에 맞는 작품을 고르고 있어요')).toBeInTheDocument();
    // PD 리뷰(#132): 고르는 동안은 캐릭터 모션을 재생하고, 답이 나오면 멈춘 캐릭터로 바뀐다
    const avatars = () => [...document.querySelectorAll('img')].map((image) => image.getAttribute('src'));
    expect(avatars()).toContain('/assets/figma/chat/thinking.webp');
    await user.type(await composer(), '새 질문');
    expect(screen.getByRole('button', { name: '보내기' })).toBeDisabled();
    Object.assign(answer, { status: 'COMPLETED', text: '다 됐어요' });
    expect(await screen.findByText('다 됐어요', {}, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '보내기' })).toBeEnabled();
    expect(avatars()).not.toContain('/assets/figma/chat/thinking.webp');
  });

  it('다른 답변이 처리 중이라 거절되면 차감 안내 없이 문구를 돌려준다', async () => {
    member();
    server.use(http.post(CHAT_POST, () => fail(409, 'CHAT_REQUEST_IN_PROGRESS')));
    const { user } = renderChat();
    await send(user, '영화');
    await waitFor(async () => expect(await composer()).toHaveValue('영화'));
    expect(screen.queryByText('다시 보낸 질문이 접수되면 1회가 차감돼요.')).not.toBeInTheDocument();
  });
});

describe('visibleHistory', () => {
  const turn = (userMessageIds: string[]) => ({ userMessageIds }) as ChatTurn;
  const older = message({ messageId: 'old', text: '이전' });
  const olderAnswer = message({ messageId: 'old-answer', role: 'ASSISTANT' });
  const mine = message({ messageId: 'mine', text: '이번' });
  const processing = message({ messageId: 'mine-answer', role: 'ASSISTANT', status: 'PROCESSING' });

  it('살아 있는 턴의 질문과 처리 중인 답변을 기록에서 뺀다', () => {
    const shown = visibleHistory([older, olderAnswer, mine, processing], [turn(['mine'])]);
    expect(shown.map((item) => item.messageId)).toEqual(['old', 'old-answer']);
  });

  it('턴이 없으면 기록을 그대로 둔다', () => {
    expect(visibleHistory([mine, processing], [])).toHaveLength(2);
  });

  it('턴 뒤에 온 다른 질문은 남긴다', () => {
    const next = message({ messageId: 'next' });
    expect(visibleHistory([mine, processing, next], [turn(['mine'])]).map((item) => item.messageId)).toEqual(['next']);
  });
});

describe('재시도 키', () => {
  it('서버가 실패를 돌려주면 접수된 요청이므로 새 키로 다시 보낸다', async () => {
    member();
    const keys: Array<string | null> = [];
    let calls = 0;
    server.use(
      http.post(CHAT_POST, ({ request }) => {
        keys.push(request.headers.get('Idempotency-Key'));
        calls += 1;
        if (calls === 1) return HttpResponse.error();
        return ok(failedRequest());
      }),
    );
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    await user.click(await screen.findByRole('button', { name: '다시 시도' }));
    await waitFor(() => expect(keys).toHaveLength(3));
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });
});

describe('스트리밍 중 대화 다시 불러오기', () => {
  it('진행 중인 답변이 있으면 다시 불러오기를 막는다', async () => {
    member();
    let calls = 0;
    server.use(
      http.post(CHAT_POST, () => {
        calls += 1;
        const stream = new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(accepted));
            if (calls === 1) controller.close();
          },
        });
        return new HttpResponse(stream, { headers: { 'Content-Type': 'text/event-stream' } });
      }),
      http.get('*/api/chat/v1/chat-requests/:id', () => fail(404, 'COMMON_NOT_FOUND')),
    );
    const { user } = renderApp(CHAT_PATH);
    await send(user, '첫 질문');
    const reload = await screen.findByRole('button', { name: '대화 다시 불러오기' });
    await send(user, '둘째 질문');
    await waitFor(() => expect(reload).toBeDisabled());
  });
});

describe('분류 칩과 조건', () => {
  it('러닝타임 칩은 하나만 선택된다', async () => {
    member();
    const { user } = renderApp(CHAT_PATH);
    await user.click(await screen.findByRole('button', { name: '필터' }));
    await user.click(await screen.findByRole('button', { name: '30분 이내' }));
    await user.click(screen.getByRole('button', { name: '2시간 이상' }));
    expect(screen.getByRole('button', { name: '2시간 이상 필터 제거' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '30분 이내 필터 제거' })).not.toBeInTheDocument();
  });

  it('모순된 조건은 보내지 않고 입력을 지우지 않는다', async () => {
    member();
    const posts = vi.fn();
    server.use(
      http.post(CHAT_POST, () => {
        posts();
        return fail(400, 'COMMON_INVALID_INPUT');
      }),
    );
    const { user } = renderApp(CHAT_PATH);
    await send(user, '30분 이내 2시간 이상');
    expect(await composer()).toHaveValue('30분 이내 2시간 이상');
    expect(await screen.findByText(/러닝타임/, { selector: 'p' })).toBeInTheDocument();
    expect(posts).not.toHaveBeenCalled();
  });
});

describe('커스텀 설정', () => {
  it('로그아웃하면 선택과 멱등 키를 버린다', async () => {
    member();
    renderApp('/');
    await waitFor(() => expect(sessionStore.getState().accessToken).toBeTruthy());
    const { idempotencyKey } = setupStore.getState();
    setupStore.setState({ genreIds: GENRES, ottProviderIds: ['netflix'] });
    sessionStore.setState({ accessToken: null });
    expect(setupStore.getState()).toMatchObject({ genreIds: [], ottProviderIds: [] });
    expect(setupStore.getState().idempotencyKey).not.toBe(idempotencyKey);
  });

  it('1단계를 거치지 않으면 1단계로 돌아간다', async () => {
    asMember();
    const { router } = renderApp('/persona/setup/genres');
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/ott'));
  });

  it('같은 내용의 재시도는 키를 유지한다. 3단계 국가는 보내지 않아 건너뛰기도 같은 내용이다(#117)', async () => {
    asMember();
    setupStore.setState({ genreIds: GENRES, ottConfirmed: true });
    const keys: Array<string | null> = [];
    server.use(
      http.post(PERSONA_POST, ({ request }) => {
        keys.push(request.headers.get('Idempotency-Key'));
        return fail(500, 'INTERNAL_ERROR');
      }),
    );
    const { user } = renderApp('/persona/setup/era');
    await user.click(await screen.findByRole('button', { name: '다음' }));
    await waitFor(() => expect(keys).toHaveLength(1));
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: '다음' }));
    await waitFor(() => expect(keys).toHaveLength(2));
    await waitFor(() => expect(screen.getByRole('button', { name: '건너뛰기' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: '건너뛰기' }));
    await waitFor(() => expect(keys).toHaveLength(3));
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).toBe(keys[0]);
  });
});

describe('Dialog 키보드', () => {
  const dialog = (onClose = () => {}) =>
    render(
      <>
        <button>바깥</button>
        <Dialog open title="확인" onClose={onClose}>
          <button>첫째</button>
          <button>둘째</button>
        </Dialog>
      </>,
    );

  it('패널 자체에 포커스가 있어도 Shift+Tab이 밖으로 나가지 않는다', async () => {
    dialog();
    screen.getByRole('dialog').focus();
    await userEvent.tab({ shift: true });
    expect(screen.getByRole('button', { name: '둘째' })).toHaveFocus();
  });

  it('포커스가 패널 밖으로 나가면 패널로 되돌린다', () => {
    dialog();
    screen.getByRole('button', { name: '바깥' }).focus();
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
  });

  it('포커스를 잃어도 Escape로 닫힌다', async () => {
    const onClose = vi.fn();
    dialog(onClose);
    (document.activeElement as HTMLElement).blur();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('포커스를 잃어도 Tab은 패널 안으로 들어온다', async () => {
    dialog();
    (document.activeElement as HTMLElement).blur();
    await userEvent.tab();
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
  });
});

describe('회원가입 이메일', () => {
  it('코드를 받은 뒤 이메일을 고치면 인증을 처음부터 다시 한다', async () => {
    const { user } = renderApp('/signup');
    const email = await screen.findByRole('textbox', { name: '이메일' });
    await user.type(email, 'a@example.com');
    await user.click(screen.getByRole('button', { name: '인증 코드 받기' }));
    await screen.findByRole('textbox', { name: '인증 코드' });
    await user.type(email, 'x');
    expect(screen.queryByRole('textbox', { name: '인증 코드' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '인증 코드 받기' })).toBeInTheDocument();
  });
});

describe('세션 복원 실패', () => {
  it('다시 시도는 쿨다운을 기다리지 않고 바로 복원한다', async () => {
    asMember();
    server.use(http.post('*/api/auth/v1/token/refresh', () => fail(503, 'COMMON_SERVICE_UNAVAILABLE')));
    const { user } = renderApp('/mypage');
    const retry = await screen.findByRole('button', { name: '다시 시도' });
    server.resetHandlers();
    await user.click(retry);
    await waitFor(() => expect(sessionStore.getState().accessToken).toBeTruthy());
  });

  it('로그인하면 복원 실패 상태가 남지 않는다', () => {
    bootstrapStore.setState({ status: 'failed' });
    sessionStore.setState({ accessToken: 'token' });
    expect(bootstrapStore.getState().status).toBe('ready');
  });
});

describe('이동과 표시', () => {
  it('상세로 바로 들어오면 돌아가기가 앱 안에 머문다', async () => {
    const { user, router } = renderApp('/contents/content-1');
    await user.click(await screen.findByRole('button', { name: '돌아가기' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/search'));
  });

  it('잘못 인코딩된 채팅 주소에도 화면이 유지된다', async () => {
    renderApp('/chat/%E0%A4%A');
    await screen.findByRole('complementary');
    expect(screen.queryByText('화면을 표시하지 못했어요')).not.toBeInTheDocument();
  });

  it('볼 수 없는 시청처 로고는 카드에 보이지 않는다', async () => {
    member();
    const content = contents[0];
    const recommendation: RecommendationResult = {
      recommendationId: 'rec-1',
      personaId: 'custom-1',
      items: [
        {
          content,
          reason: '이유',
          watchProviders: [{ ottProviderId: 'disney', name: '디즈니+', available: false }],
          externalRating: null,
        },
      ],
      shortage: false,
      aiGenerated: true,
      createdAt: '2026-11-04T00:00:00+09:00',
    };
    seedConversation([message({ text: '질문' }), message({ role: 'ASSISTANT', text: '답', recommendation })]);
    renderApp(CHAT_PATH);
    const card = await screen.findByRole('article');
    // PD 리뷰(#126, 12/13): 안내 문구 대신 보러 가기를 비활성으로 보여 준다
    expect(within(card).getByRole('button', { name: '보러 가기' })).toBeDisabled();
    expect(within(card).getByRole('button', { name: '보러 가기' })).toHaveAccessibleDescription('지금 볼 수 있는 곳을 찾지 못했어요');
    expect(within(card).queryByRole('img', { name: '디즈니+' })).not.toBeInTheDocument();
  });
});

describe('보러 가기', () => {
  const popup = () => ({ opener: {} as unknown, location: { href: '' }, close: vi.fn() });

  afterEach(() => vi.restoreAllMocks());

  it('클릭 기록 응답의 targetUrl로 새 창을 연다', async () => {
    asMember();
    const opened = popup();
    vi.spyOn(window, 'open').mockReturnValue(opened as unknown as Window);
    const { user } = renderApp('/contents/content-1');
    await user.click(await screen.findByRole('button', { name: '보러 가기' }));
    await user.click(await screen.findByRole('button', { name: '넷플릭스에서 보기' }));
    await waitFor(() => expect(opened.location.href).toBe('https://example.com/watch/netflix'));
    expect(opened.opener).toBeNull();
    expect(mockState.watched).toEqual([{ contentId: 'content-1', ottProviderId: 'netflix', owner: 'mock-user' }]);
  });

  it('기록에 실패하면 빈 창을 닫고 안내한다', async () => {
    asMember();
    const opened = popup();
    vi.spyOn(window, 'open').mockReturnValue(opened as unknown as Window);
    server.use(http.post('*/api/chat/v1/contents/:id/watch-clicks', () => fail(500, 'INTERNAL_ERROR')));
    const { user } = renderApp('/contents/content-1');
    await user.click(await screen.findByRole('button', { name: '보러 가기' }));
    await user.click(await screen.findByRole('button', { name: '넷플릭스에서 보기' }));
    await waitFor(() => expect(opened.close).toHaveBeenCalled());
    expect(await screen.findByText('시청처로 이동하지 못했어요. 다시 시도해 주세요.')).toBeInTheDocument();
  });

  it('http가 아닌 주소로는 이동하지 않는다', async () => {
    asMember();
    const opened = popup();
    vi.spyOn(window, 'open').mockReturnValue(opened as unknown as Window);
    server.use(
      http.post('*/api/chat/v1/contents/:id/watch-clicks', () =>
        ok({ contentId: 'content-1', ottProviderId: 'netflix', targetUrl: 'javascript:alert(1)', watched: true }, 201),
      ),
    );
    const { user } = renderApp('/contents/content-1');
    await user.click(await screen.findByRole('button', { name: '보러 가기' }));
    await user.click(await screen.findByRole('button', { name: '넷플릭스에서 보기' }));
    await waitFor(() => expect(opened.close).toHaveBeenCalled());
    expect(opened.location.href).toBe('');
  });
});
