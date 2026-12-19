import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { MOCK_EMAIL_CODE } from '@/mocks/data';
import { RECOVERY_EMAIL, seedPasswordChangedNotice, seedRecoveryAccount, seedSocialSignup } from '@/mocks/scenarios/auth';
import { PageStory } from '../PageStory';

/**
 * Figma 「② 로그인 · 회원가입」 섹션(2834:40919)의 프레임마다 하나씩.
 * 입력 뒤 상태(인증 코드 단계, 오류 등)는 play 함수로 실제 화면을 조작해 만든다. 가짜 API(MSW) 값만 쓴다.
 */
const meta = {
  title: 'Pages/로그인·계정',
  component: PageStory,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PageStory>;

export default meta;
type Story = StoryObj<typeof meta>;
type Canvas = ReturnType<typeof within>;

const NEW_PASSWORD = 'NewPassword123!';
const field = (canvas: Canvas, label: string) => canvas.findByLabelText(label, { exact: true }, { timeout: 4000 });

async function typeEmail(canvas: Canvas, email = RECOVERY_EMAIL) {
  await userEvent.type(await field(canvas, '이메일'), email);
}
/** 이메일을 넣고 인증 코드를 받아 코드 입력 단계로 간다 */
async function requestCode(canvas: Canvas, email = RECOVERY_EMAIL) {
  await typeEmail(canvas, email);
  await userEvent.click(canvas.getByRole('button', { name: '인증 코드 받기' }));
  await field(canvas, '인증 코드');
}
async function submitCode(canvas: Canvas, submitLabel: string, code = MOCK_EMAIL_CODE) {
  await userEvent.type(await field(canvas, '인증 코드'), code);
  await userEvent.click(canvas.getByRole('button', { name: submitLabel, exact: true }));
}
/** 비밀번호 재설정에서 새 비밀번호 입력 단계까지 간다 */
async function toNewPassword(canvas: Canvas) {
  await requestCode(canvas);
  await submitCode(canvas, '다음');
  await field(canvas, '새 비밀번호');
}

export const AUTH_001_기본: Story = { args: { path: '/login', heading: '반가워요, 오늘 뭘 볼지, 바로 골라드릴게요!' } };

/** AUTH-002 가입 폼과 인라인 약관 */
export const AUTH_002_기본: Story = { args: { path: '/signup', heading: '이메일 가입하기' } };

/** AUTH-004 구글·네이버에서 처음 돌아온 사람. 닉네임과 약관만 받는다 */
export const AUTH_004_소셜가입: Story = {
  args: { path: '/sso/callback?result=SIGNUP_REQUIRED&provider=google', heading: '소셜 계정으로 가입하기', seed: seedSocialSignup },
};

/** AUTH-004 닉네임과 필수 약관을 비우고 누른 상태 */
export const AUTH_004_소셜가입_입력안함: Story = {
  args: { path: '/sso/callback?result=SIGNUP_REQUIRED&provider=naver', heading: '소셜 계정으로 가입하기', seed: seedSocialSignup },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(await field(canvas, '닉네임'), '새회원');
    await userEvent.click(canvas.getByRole('button', { name: '가입하기' }));
    await expect(await canvas.findByText('필수 약관에 동의해 주세요.')).toBeInTheDocument();
  },
};

/** AUTH-004 제공자 응답이 실패하면 로그인 화면으로 돌아와 안내한다 */
export const AUTH_004_소셜로그인실패: Story = {
  args: { path: '/sso/callback?result=ERROR&provider=google&error=SSO_PROVIDER_ERROR', heading: '반가워요, 오늘 뭘 볼지, 바로 골라드릴게요!' },
};

export const AUTH_003_계정찾기링크: Story = { args: { path: '/login?mode=password', heading: '반가워요, 오늘 뭘 볼지, 바로 골라드릴게요!' } };

export const FIND_ID_001_이메일입력: Story = {
  args: { path: '/find-id', heading: '아이디 찾기', seed: seedRecoveryAccount },
  play: async ({ canvasElement }) => {
    await typeEmail(within(canvasElement));
  },
};

export const FIND_ID_002_인증코드입력: Story = {
  args: { path: '/find-id', heading: '아이디 찾기', seed: seedRecoveryAccount },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await requestCode(canvas);
    await userEvent.type(await field(canvas, '인증 코드'), MOCK_EMAIL_CODE);
  },
};

export const FIND_ID_002_코드틀림: Story = {
  args: { path: '/find-id', heading: '아이디 찾기', seed: seedRecoveryAccount },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await requestCode(canvas);
    await submitCode(canvas, '아이디 찾기', '000000');
    await expect(await canvas.findByText('인증 코드가 맞지 않아요. 다시 확인해 주세요.')).toBeInTheDocument();
  },
};

/** 1분 안에 다시 보내면 가짜 API가 429를 준다 */
export const FIND_ID_002_재요청제한: Story = {
  args: { path: '/find-id', heading: '아이디 찾기', seed: seedRecoveryAccount },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await requestCode(canvas);
    await userEvent.type(await field(canvas, '인증 코드'), MOCK_EMAIL_CODE);
    await userEvent.click(canvas.getByRole('button', { name: '다시 보내기' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('인증 코드는 1분에 한 번 받을 수 있어요.');
  },
};

/** 가입하지 않은 이메일: 인증 뒤 조회가 404라 이메일 입력 단계로 돌아가 오류를 보여 준다 */
export const FIND_ID_002_계정없음: Story = {
  args: { path: '/find-id', heading: '아이디 찾기' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await requestCode(canvas);
    await submitCode(canvas, '아이디 찾기');
    await expect(await canvas.findByText('가입한 계정이 없어요. 이메일을 다시 확인해 주세요.')).toBeInTheDocument();
  },
};

export const FIND_ID_003_결과: Story = {
  args: { path: '/find-id', heading: '아이디 찾기', seed: seedRecoveryAccount },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await requestCode(canvas);
    await submitCode(canvas, '아이디 찾기');
    await canvas.findByRole('heading', { name: '아이디를 찾았어요' });
  },
};

export const RESET_PW_001_이메일입력: Story = {
  args: { path: '/reset-password', heading: '비밀번호 재설정', seed: seedRecoveryAccount },
  play: async ({ canvasElement }) => {
    await typeEmail(within(canvasElement));
  },
};

export const RESET_PW_002_인증코드입력: Story = {
  args: { path: '/reset-password', heading: '비밀번호 재설정', seed: seedRecoveryAccount },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await requestCode(canvas);
    await userEvent.type(await field(canvas, '인증 코드'), MOCK_EMAIL_CODE);
  },
};

export const RESET_PW_003_새비밀번호: Story = {
  args: { path: '/reset-password', heading: '비밀번호 재설정', seed: seedRecoveryAccount },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await toNewPassword(canvas);
    await userEvent.type(await field(canvas, '새 비밀번호'), NEW_PASSWORD);
  },
};

/** 인증 시간(5분)이 지난 상태. play 동안만 시계를 5분 넘게 앞으로 돌렸다가 되돌린다 */
export const RESET_PW_003_인증시간만료: Story = {
  args: { path: '/reset-password', heading: '비밀번호 재설정', seed: seedRecoveryAccount },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await toNewPassword(canvas);
    const realNow = Date.now;
    const later = realNow() + 301_000;
    Date.now = () => later;
    try {
      await expect(await canvas.findByText('인증 시간이 지났어요', {}, { timeout: 4000 })).toBeInTheDocument();
    } finally {
      Date.now = realNow;
    }
  },
};

export const RESET_PW_003_형식오류: Story = {
  args: { path: '/reset-password', heading: '비밀번호 재설정', seed: seedRecoveryAccount },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await toNewPassword(canvas);
    await userEvent.type(await field(canvas, '새 비밀번호'), 'short');
    await userEvent.click(canvas.getByRole('button', { name: '비밀번호 바꾸기' }));
    await expect(await canvas.findByText('10~64자, 영문·숫자·특수문자 중 2종류 이상으로 입력해 주세요.')).toBeInTheDocument();
  },
};

export const RESET_PW_003_확인불일치: Story = {
  args: { path: '/reset-password', heading: '비밀번호 재설정', seed: seedRecoveryAccount },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await toNewPassword(canvas);
    await userEvent.type(await field(canvas, '새 비밀번호'), NEW_PASSWORD);
    await userEvent.type(await field(canvas, '새 비밀번호 확인'), 'different123!');
    await userEvent.click(canvas.getByRole('button', { name: '비밀번호 바꾸기' }));
    await expect(await canvas.findByText('비밀번호가 일치하지 않아요.')).toBeInTheDocument();
  },
};

/** 비밀번호를 바꾼 뒤 돌아온 로그인 화면과 안내 */
export const AUTH_003_재설정완료: Story = {
  args: { path: '/login?mode=password', heading: '반가워요, 오늘 뭘 볼지, 바로 골라드릴게요!', seed: seedPasswordChangedNotice },
};
