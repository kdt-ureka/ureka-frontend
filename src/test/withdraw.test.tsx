import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, it } from 'vitest';
import { mockState } from '@/mocks/state';
import { asMember, renderApp, server, setupAppServer } from './app-helpers';
import { fail } from './http-helpers';

setupAppServer();

async function openDialog() {
  asMember();
  const app = renderApp('/mypage');
  await app.user.click(await screen.findByRole('button', { name: '회원 탈퇴' }));
  const dialog = within(await screen.findByRole('dialog', { name: '회원 탈퇴' }));
  const submit = async (email: string, password: string) => {
    for (const [label, value] of [
      [/이메일/, email],
      [/비밀번호/, password],
    ] as const) {
      const field = dialog.getByLabelText(label);
      await app.user.clear(field);
      await app.user.type(field, value);
    }
    await app.user.click(dialog.getByRole('button', { name: '확인' }));
  };
  return { ...app, dialog, submit };
}

const done = () => screen.queryByRole('dialog', { name: '회원 탈퇴가 완료되었습니다' });

describe('회원 탈퇴 본인 확인 (API-AUTH-009)', () => {
  it('입력한 이메일과 비밀번호를 서버에 보낸다', async () => {
    const bodies: unknown[] = [];
    server.use(
      http.delete('*/api/auth/v1/users/me', async ({ request }) => {
        bodies.push(await request.json());
        return fail(503, 'COMMON_SERVICE_UNAVAILABLE');
      }),
    );
    const { dialog, submit } = await openDialog();
    await submit('mock@example.com', 'ureka12345');
    expect(await dialog.findByText('지금은 서비스를 이용할 수 없어요. 잠시 후 다시 시도해 주세요.')).toBeInTheDocument();
    expect(bodies).toEqual([{ email: 'mock@example.com', password: 'ureka12345' }]);
    expect(done()).not.toBeInTheDocument();
  });

  it('틀리면 틀린 칸 아래에 안내하고 탈퇴하지 않으며, 고치면 탈퇴한다', async () => {
    const { dialog, submit } = await openDialog();
    const members = mockState.users.length;

    await submit('someone-else@example.com', 'wrong-password-1');
    expect(await dialog.findByText('이메일을 확인해 주세요.')).toBeInTheDocument();
    expect(dialog.getByText('비밀번호를 확인해 주세요.')).toBeInTheDocument();

    await submit('mock@example.com', 'wrong-password-1');
    await waitFor(() => expect(dialog.queryByText('이메일을 확인해 주세요.')).not.toBeInTheDocument());
    expect(await dialog.findByText('비밀번호를 확인해 주세요.')).toBeInTheDocument();
    expect(done()).not.toBeInTheDocument();
    expect(mockState.users).toHaveLength(members);

    await submit('mock@example.com', 'ureka12345');
    await waitFor(() => expect(done()).toBeInTheDocument());
    expect(mockState.users).toHaveLength(members - 1);
  });
});
