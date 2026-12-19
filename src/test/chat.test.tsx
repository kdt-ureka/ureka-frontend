import { screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { endpoints, type Message, type Persona } from '@/app/api/contract';
import { signIn } from '@/app/api/session';
import { contents } from '@/mocks/data';
import { mockState } from '@/mocks/state';
import { asMember, renderApp as renderBaseApp, server, setupAppServer } from './app-helpers';
import { accepted, frame } from './http-helpers';

setupAppServer();

const custom: Persona = {
  personaId: 'custom-1',
  type: 'CUSTOM',
  name: '나의 렉캉이',
  description: null,
  preferences: { genreIds: ['a', 'b', 'c'], ottProviderIds: [], eraIds: [] },
};

const CHAT_POST = '*/api/chat/v1/personas/:id/chat-requests';
const FAILURE = '잠시 문제가 생겼어요. 다시 시도해 주세요.';
const LIMIT = '오늘 질문 횟수를 모두 사용했어요. 내일 다시 이용할 수 있어요.';
const CHAT_PATH = '/chat/custom-1';

function member() {
  asMember();
  mockState.customPersonas['mock-user'] = structuredClone(custom);
}

// 채팅 화면 검증은 쿠키 기반 세션 복원 요청과 분리한다. 회원 여부는 각 테스트의 mockState로 정한다.
function renderApp(path: string) {
  if (mockState.currentUserId) signIn('mock-access-token');
  return renderBaseApp(path, { skipSessionRestore: true });
}

const scenario = (name: string) => localStorage.setItem('ureka.mock.scenario', name);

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

describe('메시지 전송과 스트리밍', () => {
  it('비회원이 시스템 채팅 주소로 직접 와도 채팅을 열지 않고 로그인으로 보낸다', async () => {
    const { router } = renderApp('/chat/system-rekkang');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(screen.queryByRole('textbox', { name: '메시지' })).not.toBeInTheDocument();
  });

  it('회원은 시스템 페르소나 환영 문구에 다른 사람 이름을 쓰지 않는다', async () => {
    member();
    renderApp('/chat/system-rekkang');
    expect(await screen.findByText('오늘 볼 한 편, 같이 골라요')).toBeInTheDocument();
    expect(screen.queryByText(/원재/)).not.toBeInTheDocument();
  });

  it('답변을 스트리밍으로 보여주고 추천 카드 3개와 남은 횟수를 갱신한다', async () => {
    member();
    const { user } = renderApp(CHAT_PATH);
    await send(user, '퇴근하고 볼 거');
    expect(await screen.findByText('요청하신 분위기에 맞는 작품을 골라 봤어요.')).toBeInTheDocument();
    expect(await screen.findAllByRole('article')).toHaveLength(3);
    expect(screen.getByRole('heading', { name: '동네 한 바퀴 식당' })).toBeInTheDocument();
    expect(screen.getByText('퇴근하고 볼 거')).toBeInTheDocument();
    expect(screen.getByText(quotaText(29))).toBeInTheDocument();
    expect(await composer()).toHaveValue('');
    expect(screen.queryByRole('group', { name: '분류 선택' })).not.toBeInTheDocument();
  });

  it('첫 질문을 Enter로 보내면 대화 입력창으로 바뀌어도 포커스를 이어 간다', async () => {
    member();
    const { user } = renderApp(CHAT_PATH);
    await user.type(await composer(), '퇴근하고 볼 거{Enter}');
    expect(await screen.findByText('요청하신 분위기에 맞는 작품을 골라 봤어요.')).toBeInTheDocument();
    expect(await composer()).toHaveFocus();
    await user.keyboard('하나 더');
    expect(await composer()).toHaveValue('하나 더');
  });

  it('전송 중에는 입력창을 유지하고 전송만 막는다', async () => {
    member();
    localStorage.setItem('ureka.mock.chatDelayMs', '40');
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    const input = await composer();
    expect(input).toBeEnabled();
    await user.type(input, '다음 질문');
    expect(input).toHaveValue('다음 질문');
    expect(screen.getByRole('button', { name: '보내기' })).toBeDisabled();
    await screen.findAllByRole('article');
    await waitFor(() => expect(screen.getByRole('button', { name: '보내기' })).toBeEnabled());
  });

  it('2,000자를 넘으면 보내지 않고 안내한다', async () => {
    member();
    const { user } = renderApp(CHAT_PATH);
    const input = await composer();
    await user.click(input);
    await user.paste('가'.repeat(2001));
    await user.click(screen.getByRole('button', { name: '보내기' }));
    expect(await screen.findByText('메시지는 2,000자 이하로 입력해 주세요.')).toBeInTheDocument();
    expect(mockState.quotaUsed['mock-user']).toBeUndefined();
  });

  it('스트리밍 도중 떠나면 요청을 취소하고 다시 보내지 않는다', async () => {
    member();
    // 끝나지 않는 스트림을 직접 준다. MSW 소켓으로 스트림을 끊으면 undici 내부 단언이 터진다. 실제 브라우저 동작은 e2e가 본다
    const realFetch = globalThis.fetch;
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      if (!String(input).endsWith('/chat-requests')) return realFetch(input, init);
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(accepted));
          init?.signal?.addEventListener('abort', () => controller.error(init.signal?.reason));
        },
      });
      return Promise.resolve(new Response(stream, { headers: { 'Content-Type': 'text/event-stream' } }));
    });
    const { user, router } = renderApp(CHAT_PATH);
    await send(user, '영화');
    await screen.findByRole('status', { name: '답변을 만드는 중' });
    await router.navigate('/');
    await screen.findByRole('heading', { name: '오늘 뭘 볼지 고민된다면, 골라드릴게요.' });
    await delay(100);
    const posts = fetchSpy.mock.calls.filter(([input, init]) => String(input).endsWith('/chat-requests') && init?.method === 'POST');
    expect(posts).toHaveLength(1);
    expect(posts[0][1]?.signal?.aborted).toBe(true);
    fetchSpy.mockRestore();
  });

  it('응답이 끊기면 저장된 답변으로 부분 텍스트를 교체한다', async () => {
    member();
    scenario('drop-after-delta');
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    expect(await screen.findByText('요청하신 분위기에 맞는 작품을 골라 봤어요.')).toBeInTheDocument();
    expect(screen.queryByText('요청하신 분위기에')).not.toBeInTheDocument();
    expect(await screen.findAllByRole('article')).toHaveLength(3);
  });
});

describe('답변 실패', () => {
  it.each([
    { delivery: 'sse', quotaCharged: true },
    { delivery: 'status', quotaCharged: true },
    { delivery: 'status', quotaCharged: false },
    { delivery: 'status', quotaCharged: undefined },
  ])('중단 안내와 실제 차감만 표시한다 ($delivery, $quotaCharged)', async ({ delivery, quotaCharged }) => {
    member();
    const error = { code: 'CHAT_PAID_CALLS_PAUSED', message: '서버 문구' };
    const statusLookup = vi.fn(() =>
      HttpResponse.json({ data: { chatRequest: { chatRequestId: 'chatreq_1', status: 'FAILED', error, quotaCharged } } }),
    );
    server.use(
      http.post(CHAT_POST, () => {
        const body = delivery === 'sse' ? accepted + frame('error', { chatRequestId: 'chatreq_1', ...error, quotaCharged }) : accepted;
        return new HttpResponse(body, { headers: { 'Content-Type': 'text/event-stream' } });
      }),
      http.get('*/api/chat/v1/chat-requests/chatreq_1', statusLookup),
    );
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    expect(await screen.findByText('AI 기능을 일시 중단했어요. 잠시 후 다시 시도해 주세요.')).toBeInTheDocument();
    const notice = screen.queryByText('이미 차감된 질문 횟수는 돌아오지 않아요.');
    if (quotaCharged) expect(notice).toBeInTheDocument();
    else expect(notice).not.toBeInTheDocument();
    expect(statusLookup).toHaveBeenCalledTimes(delivery === 'status' ? 1 : 0);
  });

  it('부분 텍스트를 남기지 않고 차감 안내와 재시도를 보여준다', async () => {
    member();
    scenario('ai-timeout');
    server.use(
      http.post(CHAT_POST, () => {
        mockState.quotaUsed['mock-user'] = 1;
        const body = [
          'event: accepted\ndata: {"requestId":"r","chatRequestId":"q","conversationId":"c","userMessageId":"u","quota":{"limit":30,"used":1,"remaining":29,"resetsAt":"x"},"quotaCharged":true}\n\n',
          'event: delta\ndata: {"chatRequestId":"q","text":"절반만 온 답변"}\n\n',
          'event: error\ndata: {"chatRequestId":"q","code":"AI_TIMEOUT","message":"서버 문구","quotaCharged":true}\n\n',
        ].join('');
        return new HttpResponse(body, { headers: { 'Content-Type': 'text/event-stream' } });
      }),
    );
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    expect(await screen.findByText(FAILURE)).toBeInTheDocument();
    expect(screen.getByText('다시 보낸 질문이 접수되면 1회가 차감돼요.')).toBeInTheDocument();
    expect(screen.queryByText(/절반만 온 답변/)).not.toBeInTheDocument();
    expect(screen.queryByText('서버 문구')).not.toBeInTheDocument();
    expect(screen.getByText(quotaText(29))).toBeInTheDocument();
  });

  it('접수된 뒤 실패한 질문은 새 키로 다시 보내고 같은 말풍선을 쓴다', async () => {
    member();
    scenario('ai-timeout');
    const keys: Array<string | null> = [];
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith('/chat-requests')) keys.push(request.headers.get('Idempotency-Key'));
    });
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    await screen.findByText(FAILURE);
    scenario('success');
    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(await screen.findAllByRole('article')).toHaveLength(3);
    expect(screen.queryByText(FAILURE)).not.toBeInTheDocument();
    expect(screen.getAllByText('영화')).toHaveLength(1);
    expect(keys).toHaveLength(2);
    expect(keys[0]).not.toBe(keys[1]);
    server.events.removeAllListeners();
  });

  it('접수 전 실패는 차감되지 않았을 수 있어 같은 키로 재시도한다', async () => {
    member();
    const keys: Array<string | null> = [];
    let failing = true;
    server.use(
      http.post(CHAT_POST, ({ request }) => {
        keys.push(request.headers.get('Idempotency-Key'));
        if (failing) return HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'x', details: [] } }, { status: 500 });
        return undefined;
      }),
    );
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    await screen.findByText(FAILURE);
    failing = false;
    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    await screen.findAllByRole('article');
    expect(keys[1]).toBe(keys[0]);
  });

  it('최종 상태를 모르면 성공도 실패도 아닌 안내를 하고 새로 보내지 않게 한다', async () => {
    member();
    scenario('drop-after-delta');
    server.use(
      http.get('*/api/chat/v1/chat-requests/:id', () =>
        HttpResponse.json({ error: { code: 'COMMON_NOT_FOUND', message: 'x', details: [] } }, { status: 404 }),
      ),
    );
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    expect(await screen.findByText('답변 상태를 확인하지 못했어요.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '다시 시도' })).not.toBeInTheDocument();
    expect(screen.queryByText('요청하신 분위기에')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '대화 다시 불러오기' }));
    expect(await screen.findAllByRole('article')).toHaveLength(3);
    expect(screen.queryByText('답변 상태를 확인하지 못했어요.')).not.toBeInTheDocument();
    expect(screen.getAllByText('영화')).toHaveLength(1);
  });

  it('한도가 0이면 실패해도 다시 시도를 누를 수 없고 소진을 안내한다', async () => {
    member();
    mockState.quotaUsed['mock-user'] = 29;
    scenario('ai-timeout');
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    await screen.findByText(FAILURE);
    // Figma REC-004 실패-재시도 0회: 버튼은 비활성으로 남고 아래에 소진 안내가 붙는다
    await waitFor(() => expect(screen.getByRole('button', { name: '다시 시도' })).toBeDisabled());
    expect(screen.getByText(LIMIT)).toBeInTheDocument();
    expect(screen.queryByText('다시 보낸 질문이 접수되면 1회가 차감돼요.')).not.toBeInTheDocument();
  });
});

describe('일일 한도', () => {
  it('한도를 다 쓰면 입력을 막고 안내한다', async () => {
    member();
    mockState.quotaUsed['mock-user'] = 30;
    renderApp(CHAT_PATH);
    expect(await screen.findByText(LIMIT)).toBeInTheDocument();
    expect(await composer()).toBeDisabled();
    expect(screen.queryByText('로그인하면 계속 질문할 수 있어요')).not.toBeInTheDocument();
  });

  it('서버가 초과라고 하면 질문을 입력창으로 되돌리고 말풍선을 남기지 않는다', async () => {
    member();
    scenario('limit');
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    expect(await screen.findByText(LIMIT)).toBeInTheDocument();
    expect(await composer()).toHaveValue('영화');
    expect(screen.queryByText('영화', { selector: 'p' })).not.toBeInTheDocument();
    expect(screen.queryByText(FAILURE)).not.toBeInTheDocument();
  });

  it('한도를 불러오지 못하면 숫자를 지어내지 않고 입력은 막지 않는다', async () => {
    member();
    server.use(
      http.get(`*${endpoints.messageQuota}`, () =>
        HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'x', details: [] } }, { status: 500 }),
      ),
    );
    renderApp(CHAT_PATH);
    expect(await composer()).toBeEnabled();
    await delay(50);
    expect(screen.queryByText(/\/30/)).not.toBeInTheDocument();
  });
});

describe('대화 다시 열기', () => {
  it('최신순으로 나뉜 메시지 페이지를 오래된 질문부터 표시한다', async () => {
    member();
    seedConversation([]);
    const cursors: Array<string | null> = [];
    server.use(
      http.get('*/api/chat/v1/conversations/:id/messages', ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor');
        cursors.push(cursor);
        const items = cursor
          ? [message({ messageId: 'a1', role: 'ASSISTANT', text: '이전 답변' }), message({ messageId: 'u1', text: '이전 질문' })]
          : [message({ messageId: 'a2', role: 'ASSISTANT', text: '최근 답변' }), message({ messageId: 'u2', text: '최근 질문' })];
        return HttpResponse.json({
          data: { items, nextCursor: cursor ? null : 'older' },
          meta: { requestId: 'history-order' },
        });
      }),
    );
    renderApp(CHAT_PATH);
    await screen.findByText('최근 답변');
    const nodes = ['이전 질문', '이전 답변', '최근 질문', '최근 답변'].map((text) => screen.getByText(text));
    for (let i = 0; i < nodes.length - 1; i++) {
      expect(nodes[i].compareDocumentPosition(nodes[i + 1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    expect(cursors).toEqual([null, 'older']);
  });

  it('기존 대화를 보여주고 처리 중 부분 답변은 완료처럼 표시하지 않는다', async () => {
    member();
    seedConversation([
      message({ text: '지난 질문' }),
      message({ role: 'ASSISTANT', text: '지난 답변' }),
      message({ text: '방금 질문' }),
      message({ role: 'ASSISTANT', text: '부분 답', status: 'PROCESSING' }),
    ]);
    renderApp(CHAT_PATH);
    expect(await screen.findByText('지난 답변')).toBeInTheDocument();
    expect(screen.getByText('방금 질문')).toBeInTheDocument();
    expect(screen.queryByText('부분 답')).not.toBeInTheDocument();
    expect(screen.getByText('조건에 맞는 작품을 고르고 있어요')).toBeInTheDocument();
  });

  it('실패로 저장된 답변은 실패로 표시한다', async () => {
    member();
    seedConversation([message({ text: '질문' }), message({ role: 'ASSISTANT', text: '부분', status: 'FAILED' })]);
    renderApp(CHAT_PATH);
    expect(await screen.findByText('답변을 받지 못했어요.')).toBeInTheDocument();
    expect(screen.queryByText('부분')).not.toBeInTheDocument();
  });

  it('조회 실패는 빈 대화가 아니라 오류와 재시도로 보여준다', async () => {
    member();
    let failing = true;
    server.use(
      http.get('*/api/chat/v1/personas/:id/conversation', () => {
        if (failing) return HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'x', details: [] } }, { status: 500 });
        return undefined;
      }),
    );
    const { user } = renderApp(CHAT_PATH);
    expect(await screen.findByRole('button', { name: '다시 시도' })).toBeInTheDocument();
    expect(screen.queryByText('오늘 볼 한 편, 같이 골라요')).not.toBeInTheDocument();
    failing = false;
    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(await screen.findByText('오늘 볼 한 편, 같이 골라요')).toBeInTheDocument();
  });

  it('비회원이 커스텀 대화 주소로 오면 로그인으로 안내한다', async () => {
    const { router } = renderApp(CHAT_PATH);
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  });

  it('회원이 없는 페르소나로 오면 찾을 수 없다고 안내한다', async () => {
    asMember();
    renderApp('/chat/nope');
    expect(await screen.findByText('페르소나를 찾을 수 없어요')).toBeInTheDocument();
  });
});

describe('AI 페르소나 설정 카드', () => {
  it('선호하는 국가에 저장된 국가를 보여 준다 (#102, #157)', async () => {
    member();
    mockState.customPersonas['mock-user'].preferences = {
      ...mockState.customPersonas['mock-user'].preferences!,
      countryCodes: ['JP', 'KR'],
    };
    renderApp(CHAT_PATH);
    const settings = await screen.findByRole('region', { name: 'AI 페르소나 설정' });
    expect(settings).toHaveTextContent('선호하는 국가');
    expect(settings).not.toHaveTextContent('즐겨 보는 시기');
    expect(within(settings).getByText('한국')).toBeInTheDocument();
    expect(within(settings).getByText('일본')).toBeInTheDocument();
  });
});

describe('분류 선택', () => {
  it('첫 필터부터 칩과 추가 입력을 표시하고 초기화는 직접 입력한 글을 보존한다', async () => {
    member();
    const { user } = renderApp(CHAT_PATH);
    const input = await composer();
    await user.type(input, '가볍게');
    await user.click(screen.getByRole('button', { name: '필터' }));
    const chip = screen.getByRole('button', { name: '밥 먹으면서' });
    await user.click(chip);
    expect(input).toHaveValue('가볍게');
    expect(input).toHaveAttribute('placeholder', '추가 입력');
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '밥 먹으면서 필터 제거' })).toBeInTheDocument();
    expect(mockState.quotaUsed['mock-user']).toBeUndefined();
    await user.click(screen.getByRole('button', { name: '선택 초기화' }));
    expect(input).toHaveValue('가볍게');
    expect(chip).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('button', { name: '밥 먹으면서 필터 제거' })).not.toBeInTheDocument();
  });

  it('입력창에서 개별 칩을 지우고 옵션 선택은 그대로 남긴다', async () => {
    member();
    const { user } = renderApp(CHAT_PATH);
    await composer();
    await user.click(screen.getByRole('button', { name: '필터' }));
    await user.click(screen.getByRole('button', { name: '30분 이내' }));
    await user.click(screen.getByRole('checkbox', { name: '이미 본 콘텐츠 제외' }));
    await user.click(screen.getByRole('button', { name: '30분 이내 필터 제거' }));
    expect(screen.getByRole('button', { name: '30분 이내' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('checkbox', { name: '이미 본 콘텐츠 제외' })).toBeChecked();
  });

  it('필터와 직접 입력을 텍스트로 보내고 기존 API 조건을 유지한다', async () => {
    member();
    let body: unknown;
    server.use(
      http.post(CHAT_POST, async ({ request }) => {
        body = await request.clone().json();
        return undefined;
      }),
    );
    const { user } = renderApp(CHAT_PATH);
    const input = await composer();
    await user.click(screen.getByRole('button', { name: '필터' }));
    // PD 리뷰(#126, 12/14 · Figma REC-003 3857:52464): 칩은 시안의 상황 3 · 상태 4 · 러닝타임 4개다
    const panel = within(screen.getByRole('group', { name: '분류 선택' }));
    const chips = panel.getAllByRole('button').map((chip) => chip.textContent);
    expect(chips).toEqual([
      '밥 먹으면서',
      '자기 전에',
      '같이 볼 거',
      '가볍게 보고 싶어',
      '몰입이 필요해',
      '웃고 싶어',
      '위로받고 싶어',
      '30분 이내',
      '1시간 이내',
      '2시간 이내',
      '2시간 이상',
      '선택 초기화',
    ]);
    await user.click(screen.getByRole('button', { name: '위로받고 싶어' }));
    await user.click(screen.getByRole('button', { name: '1시간 이내' }));
    await user.type(input, '가볍게');
    await user.click(screen.getByRole('button', { name: '보내기' }));
    await screen.findAllByRole('article');
    // Figma REC-001(4778:18997) 말풍선처럼 조건과 입력을 글자로만 잇는다(#102)
    expect(body).toEqual({ text: '위로받고 싶어  1시간 이내  가볍게', conditions: { moodIds: ['mood-comfort'], maxRuntimeMinutes: 60 } });
    expect(screen.getByText('위로받고 싶어 1시간 이내 가볍게')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '위로받고 싶어 필터 제거' })).not.toBeInTheDocument();
  });

  it('필터는 Escape와 바깥 클릭으로 닫히고 선택은 보존된다', async () => {
    member();
    const { user } = renderApp(CHAT_PATH);
    await composer();
    const filter = screen.getByRole('button', { name: '필터' });
    expect(screen.queryByRole('group', { name: '분류 선택' })).not.toBeInTheDocument();
    await user.click(filter);
    expect(filter).toHaveAttribute('aria-expanded', 'true');
    await user.click(screen.getByRole('button', { name: '30분 이내' }));
    await user.keyboard('{Escape}');
    expect(filter).toHaveFocus();
    expect(filter).toHaveAttribute('aria-expanded', 'false');
    await user.click(filter);
    expect(screen.getByRole('button', { name: '30분 이내', pressed: true })).toBeInTheDocument();
    await user.click(screen.getByRole('heading', { name: '오늘 볼 한 편, 같이 골라요' }));
    expect(screen.queryByRole('group', { name: '분류 선택' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '30분 이내 필터 제거' })).toBeInTheDocument();
  });

  it('시스템 페르소나에는 커스텀 분류를 보여주지 않는다', async () => {
    member();
    renderApp('/chat/system-rekkang');
    await composer();
    expect(screen.queryByRole('button', { name: '30분 이내' })).not.toBeInTheDocument();
  });
});

describe('추천 카드와 재추천', () => {
  it('재추천은 메시지로 보내 한도를 쓰고 직전 작품을 1회 제외한다', async () => {
    member();
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    await screen.findAllByRole('article');
    await user.click(screen.getByRole('button', { name: '더 짧은 걸로' }));
    await waitFor(() => expect(screen.getByText(quotaText(28))).toBeInTheDocument());
    await waitFor(() => expect(screen.getAllByRole('heading', { name: '퇴근길 로맨스' })).toHaveLength(1));
    expect(screen.getAllByText('더 짧은 걸로', { selector: 'p' })).toHaveLength(1);
  });

  it('‘이미 본 거예요’ 칩도 다른 재추천처럼 그 문장을 질문으로 보낸다 (#102)', async () => {
    member();
    let body: unknown;
    server.use(
      http.post(CHAT_POST, async ({ request }) => {
        body = await request.clone().json();
        return undefined;
      }),
    );
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    await screen.findAllByRole('article');
    await user.click(screen.getByRole('button', { name: '이미 본 거예요' }));
    await waitFor(() => expect(body).toMatchObject({ text: '이미 본 거예요' }));
  });

  it('추천 카드는 추천 이유·찜·추천 안받을래요를 보여 주고, 찜은 저장하지 않는 시연 버튼이다 (#102)', async () => {
    member();
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    const [card] = await screen.findAllByRole('article');
    expect(within(card).getByText('추천 이유')).toBeInTheDocument();
    expect(within(card).queryByText('아직 반응 데이터가 없습니다')).not.toBeInTheDocument();
    const title = within(card).getByRole('heading').textContent ?? '';
    const wish = within(card).getByRole('button', { name: `${title} 찜하기` });
    await user.click(wish);
    expect(wish).toHaveAttribute('aria-pressed', 'true');
    expect(within(card).getByRole('button', { name: '추천 안받을래요' })).toBeInTheDocument();
  });

  it('추천 이유는 펼친 채로 시작하고, 버튼이나 추천 이유 칸 어디를 눌러도 접고 펼친다 (#154)', async () => {
    member();
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    const [card] = await screen.findAllByRole('article');
    const toggle = within(card).getByRole('button', { name: '추천 이유' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const reason = document.getElementById(toggle.getAttribute('aria-controls') ?? '')!;
    expect(reason).toBeVisible();
    expect(reason.textContent).not.toBe('');
    await user.click(reason);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(reason).not.toBeVisible();
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    toggle.focus();
    await user.keyboard('{Enter}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('대화 중 필터는 입력창 안 칩과 ‘콘텐츠 추천해줘.’ 안내로 보인다 (#102)', async () => {
    member();
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    await screen.findAllByRole('article');
    await user.click(screen.getByRole('button', { name: '필터' }));
    await user.click(screen.getByRole('button', { name: '밥 먹으면서' }));
    expect(screen.getByRole('button', { name: '밥 먹으면서 필터 제거' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: '메시지' })).toHaveAttribute('placeholder', '콘텐츠 추천해줘.');
    expect(screen.getByRole('button', { name: '선택 초기화' })).toBeEnabled();
  });

  it('재추천 버튼은 가장 최근 추천에만 있다', async () => {
    member();
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    await screen.findAllByRole('article');
    await user.click(screen.getByRole('button', { name: '다른 3개 보기' }));
    await waitFor(() => expect(screen.getAllByRole('article').length).toBeGreaterThan(3));
    expect(screen.getAllByRole('button', { name: '다른 3개 보기' })).toHaveLength(1);
  });

  it('추천이 부족하면 받은 편수만 보여주고 안내한다', async () => {
    member();
    mockState.ignored['mock-user'] = ['content-1', 'content-2', 'content-3', 'content-4', 'content-5'];
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    expect(await screen.findAllByRole('article')).toHaveLength(1);
    expect(screen.getByText('조건에 맞는 작품이 1편만 있어요.')).toBeInTheDocument();
  });

  it('추천이 0편이면 카드 없이 안내한다', async () => {
    member();
    mockState.ignored['mock-user'] = contents.map((item) => item.contentId);
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    expect(await screen.findByText('조건에 맞는 작품을 찾지 못했어요. 조건을 바꿔 다시 물어봐 주세요.')).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('관심 없음은 카드를 지우고 서버에 기록한다', async () => {
    member();
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    const [first] = await screen.findAllByRole('article');
    await user.click(within(first).getByRole('button', { name: '추천 안받을래요' }));
    await waitFor(() => expect(screen.queryByRole('heading', { name: '동네 한 바퀴 식당' })).not.toBeInTheDocument());
    expect(mockState.ignored['mock-user']).toEqual(['content-1']);
  });

  it('관심 없음 실패는 카드를 남기고 안내한다', async () => {
    member();
    server.use(
      http.put('*/api/chat/v1/users/me/ignored-contents/:id', () =>
        HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'x', details: [] } }, { status: 500 }),
      ),
    );
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    const [first] = await screen.findAllByRole('article');
    await user.click(within(first).getByRole('button', { name: '추천 안받을래요' }));
    expect(await screen.findByText('추천에서 제외하지 못했어요. 다시 시도해 주세요.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '동네 한 바퀴 식당' })).toBeInTheDocument();
  });

  it('카드의 보러 가기는 시청처를 새 창으로 열고 클릭을 기록한다', async () => {
    member();
    const popup = { opener: {} as unknown, location: { href: '' }, close: vi.fn() };
    const open = vi.spyOn(window, 'open').mockReturnValue(popup as unknown as Window);
    const { user } = renderApp(CHAT_PATH);
    await send(user, '영화');
    const [first] = await screen.findAllByRole('article');
    await user.click(within(first).getByRole('button', { name: '보러 가기' }));
    await user.click(within(await screen.findByRole('dialog', { name: 'OTT 보러 가기' })).getByRole('button', { name: /넷플릭스/ }));
    await waitFor(() => expect(popup.location.href).toBe('https://example.com/watch/netflix'));
    expect(mockState.watched).toEqual([{ contentId: 'content-1', ottProviderId: 'netflix', owner: 'mock-user' }]);
    open.mockRestore();
  });

  it('작품 상세로 이동한다', async () => {
    member();
    const { user, router } = renderApp(CHAT_PATH);
    await send(user, '영화');
    const [first] = await screen.findAllByRole('article');
    const title = within(first).getByRole('heading').textContent ?? '';
    await user.click(within(first).getByRole('button', { name: `${title} 상세보기` }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/contents/content-1'));
  });
});
