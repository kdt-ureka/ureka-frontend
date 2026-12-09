import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, it } from 'vitest';
import { returnPathOf, returnState } from '@/app/returnPath';
import { catalogs } from '@/mocks/data';
import { mockState } from '@/mocks/state';
import { asMember, renderApp, server, setupAppServer } from './app-helpers';
import { fail, ok } from './http-helpers';

setupAppServer();

describe('로그인 뒤 이동', () => {
  it('이전 화면이 서버의 nextPath보다 먼저다', () => {
    expect(returnPathOf(returnState('/mypage'), '/persona')).toBe('/mypage');
  });

  it('이전 화면이 없으면 nextPath, 그것도 없으면 홈이다', () => {
    expect(returnPathOf(null, '/persona')).toBe('/persona');
    expect(returnPathOf(null)).toBe('/');
  });

  it('바깥 주소로는 이동하지 않는다', () => {
    expect(returnPathOf({ from: '//evil.example' }, 'https://evil.example')).toBe('/');
  });

  it('로그인이 필요해 튕긴 화면으로 돌아간다', async () => {
    const { user, router } = renderApp('/mypage');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    await user.type(await screen.findByLabelText('아이디'), 'ureka');
    await user.type(screen.getByLabelText('비밀번호'), 'ureka12345');
    await user.click(screen.getByRole('button', { name: '로그인' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/mypage'));
  });
});

describe('회원가입 계약', () => {
  it('중복 확인은 USERNAME 값으로 보낸다', async () => {
    const fields: Array<string | null> = [];
    server.use(
      http.get('*/api/auth/v1/account-availability', ({ request }) => {
        fields.push(new URL(request.url).searchParams.get('field'));
        return ok({ field: 'USERNAME', available: true });
      }),
    );
    const { user } = renderApp('/signup');
    await user.type(await screen.findByLabelText('이메일'), 'new@example.com');
    await user.click(screen.getByRole('button', { name: '인증 코드 받기' }));
    await user.type(await screen.findByLabelText('아이디'), 'newuser');
    await user.tab();
    await waitFor(() => expect(fields).toEqual(['USERNAME']));
  });

  it('인증 코드가 틀리면 코드 칸 아래에 안내한다', async () => {
    const { user } = renderApp('/signup');
    await user.type(await screen.findByLabelText('이메일'), 'new@example.com');
    await user.click(screen.getByRole('button', { name: '인증 코드 받기' }));
    const code = await screen.findByLabelText('인증 코드');
    await user.type(code, '000000');
    await user.click(screen.getByRole('button', { name: '인증 확인' }));
    expect(await screen.findByText('인증 코드를 확인해 주세요.')).toBeInTheDocument();
  });
});

describe('준비 중 콘텐츠 유형', () => {
  it('available=false면 펼칠 수 없고 준비 중으로 보인다', async () => {
    expect(catalogs.contentTypes.find((type) => type.name === '공연')?.available).toBe(false);
    asMember();
    mockState.customPersonas = {};
    const { user } = renderApp('/persona/setup/ott');
    await user.click(await screen.findByRole('button', { name: '이용중인 OTT가 없어요' }));
    await user.click(await screen.findByRole('button', { name: /다음|건너뛰기/ }));
    const header = await screen.findByRole('button', { name: /공연/ });
    expect(header).toBeDisabled();
    expect(within(header).getByText('준비 중')).toBeInTheDocument();
  });
});

describe('닉네임 중복', () => {
  it('details가 없어도 중복이라고 안내한다', async () => {
    server.use(http.patch('*/api/auth/v1/users/me', () => fail(409, 'USER_NICKNAME_DUPLICATED')));
    asMember();
    const { user } = renderApp('/mypage');
    await user.click(await screen.findByRole('button', { name: '프로필 수정' }));
    const field = await screen.findByLabelText('닉네임');
    await user.clear(field);
    await user.type(field, '새닉네임');
    await user.click(screen.getByRole('button', { name: '수정하기' }));
    expect(await screen.findByText('이미 사용 중인 닉네임이에요.')).toBeInTheDocument();
  });
});

describe('회원가입 입력 오류 흔들기 (#125 리뷰)', () => {
  it('아이디·비밀번호·이메일이 조건에 맞지 않으면 오류 문구와 함께 입력칸을 흔든다', async () => {
    const { user } = renderApp('/signup');
    const shaking = (label: string) => /shake/.test(screen.getByLabelText(label).closest('[class*="field"]')?.className ?? '');
    const username = await screen.findByLabelText('아이디');
    expect(shaking('아이디')).toBe(false);
    await user.type(username, 'ab');
    await user.tab();
    expect(await screen.findByText(/아이디는/)).toBeInTheDocument();
    expect(shaking('아이디')).toBe(true);
    await user.type(screen.getByLabelText('비밀번호'), 'short');
    await user.tab();
    await waitFor(() => expect(shaking('비밀번호')).toBe(true));
    await user.type(screen.getByLabelText('이메일'), 'wrong');
    await user.click(screen.getByRole('button', { name: '인증 코드 받기' }));
    await waitFor(() => expect(shaking('이메일')).toBe(true));
  });

  it('인증 코드가 형식에 맞지 않으면 인증 확인을 누를 때 인증 코드 칸도 흔든다 (PD 확인)', async () => {
    const { user } = renderApp('/signup');
    await user.type(await screen.findByLabelText('이메일'), 'new@example.com');
    await user.click(screen.getByRole('button', { name: '인증 코드 받기' }));
    const code = await screen.findByPlaceholderText('인증 코드 6자리 입력');
    await user.type(code, '12');
    await user.click(screen.getByRole('button', { name: '인증 확인' }));
    await waitFor(() => expect(code.closest('[class*="field"]')?.className).toMatch(/shake/));
  });
});

describe('회원가입 닉네임 글자 수', () => {
  it('11번째 글자부터 입력되지 않고 오류 문구를 보여 준다', async () => {
    const { user } = renderApp('/signup');
    const field = await screen.findByLabelText('닉네임');
    await user.type(field, '김조리돌리기감자조리기');
    expect(field).toHaveValue('김조리돌리기감자조리');
    expect(screen.getByText('닉네임은 공백과 특수문자 없이 2~10자의 영문·숫자·한글로 입력해 주세요.')).toBeInTheDocument();
    await user.type(field, '{Backspace}');
    expect(field).toHaveValue('김조리돌리기감자조');
    expect(screen.queryByText('닉네임은 공백과 특수문자 없이 2~10자의 영문·숫자·한글로 입력해 주세요.')).not.toBeInTheDocument();
  });
});
