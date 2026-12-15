import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendChatMessage } from '@/app/api/chat';
import { signIn } from '@/app/api/session';
import { endpoints } from '@/app/api/contract';
import { mockState } from '@/mocks/state';
import { asMember, renderApp, server, setupAppServer } from './app-helpers';
import { fail, ok } from './http-helpers';

setupAppServer();

const entry = '/chat/conversations';
const stamp = '2026-12-02T12:00:00Z';

function seed(id: string, title: string, updatedAt = stamp) {
  mockState.conversations.push({
    conversationId: id,
    personaId: 'custom-1',
    title,
    personaType: 'CUSTOM',
    owner: 'mock-user',
    lastMessageAt: updatedAt,
    updatedAt,
    messages: [
      { messageId: id + '-user', role: 'USER', status: 'COMPLETED', text: title, recommendation: null, createdAt: stamp },
      {
        messageId: id + '-assistant',
        role: 'ASSISTANT',
        status: 'COMPLETED',
        text: title + ' 답변',
        recommendation: null,
        createdAt: stamp,
      },
    ],
  });
}

function seedFailedConversation() {
  seed('failed', '답변 생성에 실패한 질문');
  const conversation = mockState.conversations.find(({ conversationId }) => conversationId === 'failed')!;
  conversation.messages.pop();
  mockState.chatRecords.push({
    chatRequestId: 'failed-request',
    conversationId: 'failed',
    owner: 'mock-user',
    key: 'failed-key',
    userMessageId: 'failed-user',
    assistantMessage: {
      messageId: 'failed-assistant',
      role: 'ASSISTANT',
      status: 'FAILED',
      text: '',
      recommendation: null,
      createdAt: stamp,
    },
  });
}

describe('회원별 채팅 대화', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_CHAT_MULTI_CONVERSATIONS', 'true');
    asMember();
    mockState.customPersonas['mock-user'] = {
      personaId: 'custom-1',
      type: 'CUSTOM',
      name: '테스트',
      description: null,
      preferences: { genreIds: [], ottProviderIds: [], eraIds: [] },
    };
  });
  afterEach(() => vi.unstubAllEnvs());

  it('메뉴에서는 최근 대화를, 직접 주소에서는 대상 대화를 열고 404는 최근 대화로 복귀한다', async () => {
    seed('older', '이전 대화');
    seed('recent', '최신 대화', '2026-12-03T12:00:00Z');
    const { router, user } = renderApp(entry + '/missing');
    await screen.findByText('최신 대화 답변');
    expect(router.state.location.pathname).toBe(entry + '/recent');
    await user.click(within(screen.getByRole('region', { name: '최근 대화' })).getByRole('button', { name: '이전 대화' }));
    await screen.findByText('이전 대화 답변');
    expect(router.state.location.pathname).toBe(entry + '/older');
    expect(screen.queryByText('최신 대화 답변')).not.toBeInTheDocument();
  });

  it('새 메시지 접수를 놓쳐도 같은 키와 null 본문으로 원래 대화를 되찾는다', async () => {
    localStorage.setItem('ureka.mock.scenario', 'drop-before-accepted');
    const requests: Array<{ key: string | null; body: unknown }> = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.url.endsWith(endpoints.conversationChatRequests) && request.method === 'POST') {
        const key = request.headers.get('Idempotency-Key');
        requests.push({ key, body: await request.clone().json() });
      }
    });
    try {
      const { router, user } = renderApp(entry);
      const input = await screen.findByRole('textbox', { name: '메시지' });
      expect(router.state.location.pathname).toBe(entry + '/new');
      await user.type(input, '주말에 볼 영화');
      await user.click(screen.getByRole('button', { name: '보내기' }));
      await screen.findByText('요청하신 분위기에 맞는 작품을 골라 봤어요.');
      expect(mockState.conversations).toHaveLength(1);
      expect(mockState.quotaUsed['mock-user']).toBe(1);
      expect(router.state.location.pathname).toBe(entry + '/' + mockState.conversations[0].conversationId);
      expect(requests).toHaveLength(2);
      expect(requests[0].body).toMatchObject({ conversationId: null, text: '주말에 볼 영화' });
      expect(requests[1]).toEqual(requests[0]);
      localStorage.removeItem('ureka.mock.scenario');
      await user.type(screen.getByRole('textbox', { name: '메시지' }), '그중 짧은 영화');
      await user.click(screen.getByRole('button', { name: '보내기' }));
      await waitFor(() => expect(requests[2]?.body).toMatchObject({ conversationId: mockState.conversations[0].conversationId }));
    } finally {
      server.events.removeAllListeners('request:start');
    }
  });

  it('지금 대화의 더보기로 이름을 바꾸고 지우면 남은 대화로, 마지막 대화를 지우면 빈 입력으로 간다', async () => {
    seed('current', '현재 대화', '2026-12-03T12:00:00Z');
    seed('other', '다른 대화');
    const { router, user } = renderApp(entry + '/current');
    await screen.findByText('현재 대화 답변');
    // Figma: 더보기는 지금 보고 있는 대화에만 있다
    expect(screen.queryByRole('button', { name: '다른 대화 더보기' })).not.toBeInTheDocument();
    await user.click(within(screen.getByRole('region', { name: '최근 대화' })).getByRole('button', { name: '다른 대화' }));
    await screen.findByText('다른 대화 답변');
    await user.click(screen.getByRole('button', { name: '다른 대화 더보기' }));
    const menu = screen.getByRole('menu', { name: '다른 대화 메뉴' });
    expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['고정', '채팅방 이름 수정', '채팅 삭제']);
    await user.click(within(menu).getByRole('menuitem', { name: '채팅방 이름 수정' }));
    const field = screen.getByRole('textbox', { name: '채팅방 이름' });
    expect(field).toHaveValue('다른 대화');
    await user.clear(field);
    await user.type(field, '바뀐 제목{Enter}');
    await waitFor(() => expect(mockState.conversations.find(({ conversationId }) => conversationId === 'other')?.title).toBe('바뀐 제목'));
    await user.click(await screen.findByRole('button', { name: '바뀐 제목 더보기' }));
    await user.click(screen.getByRole('menuitem', { name: '채팅 삭제' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '채팅 삭제' }));
    await waitFor(() => expect(mockState.conversations).toHaveLength(1));
    // 지금 대화를 지우면 대화 진입으로 돌아가 남은 최근 대화를 연다
    await waitFor(() => expect(router.state.location.pathname).toBe(entry + '/current'));
    await screen.findByText('현재 대화 답변');
    await user.click(screen.getByRole('button', { name: '현재 대화 더보기' }));
    await user.click(screen.getByRole('menuitem', { name: '채팅 삭제' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '채팅 삭제' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(entry + '/new'));
  });

  it('이름 수정은 Escape로 취소하고, 고정은 화면이 정해지지 않아 누를 수 없다 (#106)', async () => {
    seed('current', '현재 대화');
    const { user } = renderApp(entry + '/current');
    await screen.findByText('현재 대화 답변');
    await user.click(screen.getByRole('button', { name: '현재 대화 더보기' }));
    expect(screen.getByRole('menuitem', { name: '고정' })).toHaveAttribute('aria-disabled', 'true');
    await user.click(screen.getByRole('menuitem', { name: '채팅방 이름 수정' }));
    await user.type(screen.getByRole('textbox', { name: '채팅방 이름' }), '안 바뀜{Escape}');
    expect(screen.queryByRole('textbox', { name: '채팅방 이름' })).not.toBeInTheDocument();
    expect(mockState.conversations[0].title).toBe('현재 대화');
  });

  it('사이드바의 새로운 대화는 빈 입력을 열고, 채팅 화면 오른쪽 위 버튼은 없다 (#106)', async () => {
    seed('current', '현재 대화');
    const { router, user } = renderApp(entry + '/current');
    await screen.findByText('현재 대화 답변');
    expect(screen.queryByRole('button', { name: '새 대화' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '대화 삭제' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '다시 설정하기' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '새로운 대화' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(entry + '/new'));
  });

  it('유레카 AI를 만든 회원은 유레카! 메뉴의 다시 설정으로 1단계에 간다 (#106)', async () => {
    seed('current', '현재 대화');
    const { router, user } = renderApp(entry + '/current');
    await screen.findByText('현재 대화 답변');
    const reset = screen.getByRole('button', { name: '유레카AI 다시 설정하기' });
    await user.hover(reset);
    expect(screen.getByRole('tooltip')).toHaveTextContent('유레카AI 다시 설정하기');
    await user.click(reset);
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/ott'));
  });

  it('10개인 경우 새 대화 입력은 되살리고 기존 대화는 그대로 보낼 수 있다', async () => {
    for (let i = 0; i < 10; i++) seed('c' + i, '대화 ' + i);
    const { user } = renderApp(entry + '/new');
    const input = await screen.findByRole('textbox', { name: '메시지' });
    await user.type(input, '저장 전 입력');
    await user.click(screen.getByRole('button', { name: '보내기' }));
    await screen.findByText(/기존 대화 하나를 삭제한 뒤/);
    expect(input).toHaveValue('저장 전 입력');
    expect(mockState.conversations).toHaveLength(10);
    await user.click(within(screen.getByRole('region', { name: '최근 대화' })).getByRole('button', { name: '대화 1' }));
    await user.type(await screen.findByRole('textbox', { name: '메시지' }), '기존 대화 계속');
    await user.click(screen.getByRole('button', { name: '보내기' }));
    await screen.findByText('요청하신 분위기에 맞는 작품을 골라 봤어요.');
    expect(mockState.conversations).toHaveLength(10);
  });

  describe('홈에서 입력한 질문 (#141)', () => {
    const prompt = '혼자 볼 예능 추천해 줘';
    const userTexts = () =>
      mockState.conversations.flatMap(({ messages }) => messages).filter(({ role }) => role === 'USER').map(({ text }) => text);

    async function askFromHome(text: string | null, start = '/') {
      const app = renderApp(start);
      if (text !== null) await app.user.type(await screen.findByRole('textbox', { name: '추천받고 싶은 내용' }), text);
      await app.user.click(await screen.findByRole('button', { name: '추천받기' }));
      return app;
    }

    it('대화가 있어도 질문을 입력하면 새 대화가 열리고 질문은 한 번만 간다', async () => {
      seed('recent', '공포 영화 추천');
      const { router } = await askFromHome(prompt);
      await screen.findByText('요청하신 분위기에 맞는 작품을 골라 봤어요.');
      await waitFor(() => expect(mockState.conversations).toHaveLength(2));
      const created = mockState.conversations.find(({ conversationId }) => conversationId !== 'recent')!;
      expect(router.state.location.pathname).toBe(entry + '/' + created.conversationId);
      expect(created.messages.filter(({ role }) => role === 'USER').map(({ text }) => text)).toEqual([prompt]);
      expect(mockState.conversations.find(({ conversationId }) => conversationId === 'recent')!.messages).toHaveLength(2);
      expect(userTexts().filter((text) => text === prompt)).toHaveLength(1);
    });

    it('입력 없이 누르면 지금처럼 최근 대화로 들어간다', async () => {
      seed('recent', '공포 영화 추천');
      const { router } = await askFromHome(null);
      await screen.findByText('공포 영화 추천 답변');
      expect(router.state.location.pathname).toBe(entry + '/recent');
      expect(mockState.conversations).toHaveLength(1);
    });

    it('대화가 10개면 안내를 보여 주고 입력한 질문을 입력창에 남긴다', async () => {
      for (let i = 0; i < 10; i++) seed('c' + i, '대화 ' + i);
      const { router } = await askFromHome(prompt);
      await screen.findByText(/기존 대화 하나를 삭제한 뒤/);
      expect(router.state.location.pathname).toBe(entry + '/new');
      expect(screen.getByRole('textbox', { name: '메시지' })).toHaveValue(prompt);
      expect(mockState.conversations).toHaveLength(10);
      expect(userTexts()).not.toContain(prompt);
    });

    it('로그인하지 않고 입력한 뒤 로그인해도 새 대화로 이어진다', async () => {
      mockState.currentUserId = null;
      seed('recent', '공포 영화 추천');
      const { router, user } = await askFromHome(prompt);
      await user.type(await screen.findByLabelText('아이디'), 'ureka');
      await user.type(screen.getByLabelText(/비밀번호/), 'ureka12345');
      await user.click(screen.getByRole('button', { name: '로그인' }));
      await screen.findByText('요청하신 분위기에 맞는 작품을 골라 봤어요.');
      await waitFor(() => expect(mockState.conversations).toHaveLength(2));
      const created = mockState.conversations.find(({ conversationId }) => conversationId !== 'recent')!;
      expect(router.state.location.pathname).toBe(entry + '/' + created.conversationId);
      expect(userTexts().filter((text) => text === prompt)).toHaveLength(1);
    });
  });

  it('처리 중인 대화의 삭제가 거절되면 오류를 안내하고 그 대화를 유지한다', async () => {
    seed('busy', '진행 중 대화');
    server.use(http.delete('*' + endpoints.conversation('busy'), () => fail(409, 'CHAT_REQUEST_IN_PROGRESS')));
    const { user, router } = renderApp(entry + '/busy');
    await user.click(await screen.findByRole('button', { name: '진행 중 대화 더보기' }));
    await user.click(screen.getByRole('menuitem', { name: '채팅 삭제' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '채팅 삭제' }));
    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent('이전 질문');
    expect(router.state.location.pathname).toBe(entry + '/busy');
  });

  it('사용자 질문만 남은 실패 대화를 다시 열면 같은 대화에 새 메시지를 보낼 수 있다', async () => {
    seedFailedConversation();
    const { user, router } = renderApp(entry + '/failed');
    await screen.findByText('답변 생성에 실패한 질문', { selector: '[role="log"] *' });
    const input = screen.getByRole('textbox', { name: '메시지' });
    expect(input).toBeEnabled();
    await user.type(input, '다시 추천해 줘');
    const sendButton = screen.getByRole('button', { name: '보내기' });
    expect(sendButton).toBeEnabled();
    await user.click(sendButton);
    await screen.findByText('요청하신 분위기에 맞는 작품을 골라 봤어요.');
    expect(router.state.location.pathname).toBe(entry + '/failed');
    expect(mockState.conversations).toHaveLength(1);
    expect(mockState.conversations[0].messages.some(({ text }) => text === '다시 추천해 줘')).toBe(true);
  });

  it('사용자 질문만 남은 실패 대화는 다시 열자마자 현재 대화 삭제가 가능하다', async () => {
    seedFailedConversation();
    const { user, router } = renderApp(entry + '/failed');
    await screen.findByText('답변 생성에 실패한 질문', { selector: '[role="log"] *' });
    await user.click(screen.getByRole('button', { name: '답변 생성에 실패한 질문 더보기' }));
    await user.click(screen.getByRole('menuitem', { name: '채팅 삭제' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '채팅 삭제' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(entry + '/new'));
    expect(mockState.conversations).toHaveLength(0);
  });

  it.each(['PROCESSING', 'COMPLETED', 'FAILED'] as const)('재생 JSON이 %s여도 원래 요청을 GET으로 확인한다', async (status) => {
    signIn('mock-member-token');
    const posted: Array<{ key: string | null; body: unknown }> = [];
    const onReplay = vi.fn();
    let polls = 0;
    const reference = { chatRequestId: 'original-request', conversationId: 'original-conversation', status };
    server.use(
      http.post('*' + endpoints.conversationChatRequests, async ({ request }) => {
        posted.push({ key: request.headers.get('Idempotency-Key'), body: await request.json() });
        return posted.length === 1
          ? new HttpResponse('', { headers: { 'Content-Type': 'text/event-stream' } })
          : ok({ chatRequest: reference });
      }),
      http.get('*' + endpoints.chatRequest(reference.chatRequestId), () => {
        polls++;
        if (status === 'PROCESSING' && polls === 1) return ok({ chatRequest: reference });
        return ok({
          chatRequest: {
            ...reference,
            status: status === 'FAILED' ? 'FAILED' : 'COMPLETED',
            quotaCharged: true,
            error: status === 'FAILED' ? { code: 'AI_TIMEOUT', message: '시간 초과' } : null,
          },
        });
      }),
    );
    const result = await sendChatMessage({
      personaId: 'custom-1',
      conversationId: null,
      text: '첫 질문',
      idempotencyKey: 'd9ebd4a3-533f-4e7a-a30f-8910748abfaa',
      recoveryIntervalMs: 0,
      onReplay,
    });
    expect(posted).toHaveLength(2);
    expect(posted[1]).toEqual(posted[0]);
    expect(polls).toBe(status === 'PROCESSING' ? 2 : 1);
    expect(onReplay.mock.calls[0][0]).toMatchObject({ chatRequestId: reference.chatRequestId, conversationId: reference.conversationId });
    expect(result.status).toBe(status === 'FAILED' ? 'failed' : 'finished');
  });
});
