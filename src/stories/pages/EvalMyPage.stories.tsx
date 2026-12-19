import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { seedEvaluationMember, seedMyPageMember } from '@/mocks/scenarios/eval-mypage';
import { PageStory } from '../PageStory';

/**
 * Figma 화면 파일 `7. 알림/평가_5`(2426:27926)와 `8.마이페이지_5`(2426:28254)의 프레임마다 스토리 하나.
 * 상호작용 뒤 상태(정렬 열림, 수정, 모달)는 play로 만든다.
 */
const meta = {
  title: 'Pages/평가·마이페이지',
  component: PageStory,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PageStory>;

export default meta;
type Story = StoryObj<typeof meta>;

const evaluation = { path: '/evaluation', heading: '평가', member: true, seed: seedEvaluationMember } as const;
const mypage = { path: '/mypage', heading: '마이페이지', member: true, seed: seedMyPageMember } as const;

const openCompleted = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  await userEvent.click(await canvas.findByRole('tab', { name: /평가 완료/ }));
  return canvas;
};

/** EVAL-001 · 기본: 평가 대기, 모든 카드가 접힌 상태 */
export const EVAL_001_기본: Story = { args: evaluation };

/** EVAL-001 · 안 봤어요 처리 후 (2426:42801): 첫 카드를 지우고 되돌리기 스낵바 */
export const EVAL_001_안봤어요처리후: Story = {
  args: evaluation,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: '동네 한 바퀴 식당 평가 요청 닫기' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('평가 요청을 지웠어요');
  },
};

/** EVAL-002 · 기본 (2426:42673): 평가 완료 목록 */
export const EVAL_002_기본: Story = {
  args: evaluation,
  play: async ({ canvasElement }) => {
    await openCompleted(canvasElement);
  },
};

/** EVAL-002 · 수정 (2426:42747): 데드라인 평가를 펼쳐 고치는 중 */
export const EVAL_002_수정: Story = {
  args: evaluation,
  play: async ({ canvasElement }) => {
    const canvas = await openCompleted(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: '데드라인 평가 수정' }));
  },
};

/** EVAL-002 · 정렬 열림 (2426:42858) */
export const EVAL_002_정렬열림: Story = {
  args: evaluation,
  play: async ({ canvasElement }) => {
    const canvas = await openCompleted(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: '작성순' }));
    await expect(canvas.getByRole('menu', { name: '정렬' })).toBeVisible();
  },
};

/** MYPAGE-001 · 기본 (2426:42938) */
export const MYPAGE_001_기본: Story = { args: mypage };

/** MYPAGE-001 · 기본 (2591:79908): 프로필 수정 모달 */
export const MYPAGE_001_프로필수정: Story = {
  args: mypage,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: '프로필 수정' }));
    await expect(await canvas.findByRole('dialog', { name: '프로필 수정' })).toBeVisible();
  },
};

/** MYPAGE-001 · 기본 (2588:64331): 프로필을 수정한 뒤 알림 */
export const MYPAGE_001_프로필수정완료: Story = {
  args: mypage,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: '프로필 수정' }));
    const dialog = within(await canvas.findByRole('dialog', { name: '프로필 수정' }));
    await userEvent.click(dialog.getByRole('button', { name: '수정하기' }));
    await expect(await canvas.findByText('프로필이 수정되었습니다')).toBeVisible();
  },
};

/** MYPAGE-001 · 회원탈퇴-001 (2588:64715): 탈퇴 확인 모달 */
export const MYPAGE_001_회원탈퇴_확인: Story = {
  args: mypage,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: '회원 탈퇴' }));
    await expect(await canvas.findByRole('dialog', { name: '회원 탈퇴' })).toBeVisible();
  },
};

/** MYPAGE-001 · 회원탈퇴: 이메일이나 비밀번호가 다르면 틀린 칸 아래에 안내하고 탈퇴하지 않는다 */
export const MYPAGE_001_회원탈퇴_본인확인실패: Story = {
  args: mypage,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: '회원 탈퇴' }));
    const dialog = within(await canvas.findByRole('dialog', { name: '회원 탈퇴' }));
    await userEvent.type(dialog.getByLabelText(/이메일/), 'wonjae@example.com');
    await userEvent.type(dialog.getByLabelText(/비밀번호/), 'wrong-password-1');
    await userEvent.click(dialog.getByRole('button', { name: '확인' }));
    await expect(await dialog.findByText('비밀번호를 확인해 주세요.')).toBeVisible();
  },
};

/** MYPAGE-001 · 회원탈퇴 (5358:27881): 탈퇴가 접수되면 캐릭터와 함께 완료 모달을 띄운다 */
export const MYPAGE_001_회원탈퇴_완료: Story = {
  args: mypage,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: '회원 탈퇴' }));
    const dialog = within(await canvas.findByRole('dialog', { name: '회원 탈퇴' }));
    await userEvent.type(dialog.getByLabelText(/이메일/), 'wonjae@example.com');
    await userEvent.type(dialog.getByLabelText(/비밀번호/), 'ureka12345');
    await userEvent.click(dialog.getByRole('button', { name: '확인' }));
    await expect(await canvas.findByRole('dialog', { name: '회원 탈퇴가 완료되었습니다' })).toBeVisible();
  },
};
