import { screen, waitFor } from '@testing-library/react';
import { expect, it } from 'vitest';
import { mockState } from '@/mocks/state';
import { renderApp, setupAppServer } from './app-helpers';

setupAppServer();

it('비회원이 홈에서 입력한 질문은 로그인과 페르소나 설정을 마친 뒤 한 번만 전송된다', async () => {
  const prompt = '퇴근하고 혼자 볼 코미디';
  const { user, router } = renderApp('/');
  await user.type(await screen.findByRole('textbox', { name: '추천받고 싶은 내용' }), prompt);
  await user.click(screen.getByRole('button', { name: '추천받기' }));

  await user.click(await screen.findByRole('button', { name: '아이디·비밀번호로 로그인' }));
  await user.type(await screen.findByLabelText(/아이디 또는 이메일/), 'ureka');
  await user.type(screen.getByLabelText(/비밀번호/), 'ureka12345');
  await user.click(screen.getByRole('button', { name: '로그인' }));

  await user.click(await screen.findByRole('button', { name: '이용중인 OTT가 없어요' }));
  await user.click(screen.getByRole('button', { name: '다음' }));
  await user.click(await screen.findByRole('button', { name: '다 좋아해요' }));
  await user.click(screen.getByRole('button', { name: '다음' }));
  await user.click(await screen.findByRole('button', { name: '건너뛰기' }));
  await user.click(await screen.findByRole('button', { name: '완료하고 시작하기' }));

  await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/chat\//));
  await waitFor(() => {
    const messages = mockState.conversations.flatMap((conversation) => conversation.messages);
    expect(messages.filter((message) => message.role === 'USER').map((message) => message.text)).toEqual([prompt]);
    expect(messages.some((message) => message.role === 'ASSISTANT')).toBe(true);
  });
  expect(router.state.location.state).toBeNull();
});
