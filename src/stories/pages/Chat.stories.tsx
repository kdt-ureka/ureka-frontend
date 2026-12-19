import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import {
  CUSTOM_CHAT_PATH,
  customPersona,
  setChatScenario,
  SYSTEM_CHAT_PATH,
  withCustomPersona,
  withIrrelevantRequest,
  withMemberQuotaUsed,
  withNoMatch,
  withResult,
  withThinking,
} from '@/mocks/scenarios/chat';
import { PageStory } from '../PageStory';

/**
 * Figma 화면 파일 HIFI-Design.v0.2의 AI 추천 채팅 프레임 (섹션 ④ 커스텀 AI 페르소나 · AI 응답별 섹션 · 최종).
 * 스토리 이름 = Figma 프레임 ID + 상태.
 */
const meta = {
  title: 'Pages/AI 추천 채팅',
  component: PageStory,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PageStory>;

export default meta;
type Story = StoryObj<typeof meta>;
type Canvas = ReturnType<typeof within>;

const WAIT = { timeout: 5000 };
const member = { path: CUSTOM_CHAT_PATH, heading: customPersona.name, member: true } as const;
/** 비회원 AI 추천은 1차 범위 밖(#54 합의)이라, 비회원이 시스템 채팅 주소로 오면 로그인 화면으로 간다 */
const guest = { path: SYSTEM_CHAT_PATH, heading: '반가워요, 오늘 뭘 볼지, 바로 골라드릴게요!' } as const;

async function ask(canvas: Canvas, text: string) {
  await userEvent.type(await canvas.findByRole('textbox', { name: '메시지' }, WAIT), text);
  await userEvent.click(canvas.getByRole('button', { name: '보내기' }));
}

/** 가짜 API를 실패 응답으로 바꿔 질문을 보내고, 실패가 보이면 바로 되돌린다 */
async function askAndFail(canvas: Canvas, text: string) {
  setChatScenario('ai-timeout');
  try {
    await ask(canvas, text);
    await canvas.findByText('잠시 문제가 생겼어요. 다시 시도해 주세요.', {}, WAIT);
  } finally {
    setChatScenario(null);
  }
}

// ── 섹션 ④ 커스텀 AI 페르소나 (회원 · 개인화 추천) ──

/** REC-001 · 기본 (2467:30529). 필터를 열기 전에는 조건 패널을 접어 둔다. */
export const REC_001_기본: Story = { args: { ...member, seed: withCustomPersona } };

/** REC-001 · 기본 (2473:33921): 칩을 고른 뒤. 선택한 필터를 입력창의 칩으로 표시한다 */
export const REC_001_기본_칩선택: Story = {
  args: { ...member, seed: withCustomPersona },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: '필터' }, WAIT));
    await userEvent.click(canvas.getByRole('button', { name: '밥 먹으면서' }));
    await userEvent.click(canvas.getByRole('button', { name: '위로받고 싶어' }));
    await userEvent.click(canvas.getByRole('button', { name: '1시간 이내' }));
    await expect(canvas.getByRole('textbox', { name: '메시지' })).toHaveAttribute('placeholder', '추가 입력');
    await expect(canvas.getByRole('button', { name: '1시간 이내 필터 제거' })).toBeInTheDocument();
  },
};

/** REC-001 · 기본 · 최근 대화 삭제1 (2591:80034). 사이드바의 대화 메뉴는 앱 레이아웃 몫이라 첫 화면만 보인다 */
export const REC_001_기본_최근대화삭제1: Story = { args: { ...member, seed: withCustomPersona } };

/** REC-001 · 기본 · 최근 대화 삭제 누른 후 (2591:79996). 이 화면에서는 오른쪽 위 '대화 삭제'로 같은 확인 창을 연다 */
export const REC_001_기본_최근대화삭제_누른후: Story = {
  args: { ...member, seed: () => withResult(3) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: '대화 삭제' }, WAIT));
    await expect(await canvas.findByRole('dialog', { name: '채팅을 삭제할까요?' })).toBeInTheDocument();
  },
};

/** REC-004 · 기본 (2482:35984): 답변을 만드는 중 */
export const REC_004_기본: Story = {
  args: { ...member, seed: withThinking },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const dots = await canvas.findByRole('status', { name: '답변을 만드는 중' }, WAIT);
    await expect(dots.children).toHaveLength(3);
  },
};

/** REC-005 · 기본 (2482:36363): 추천 3편과 재추천 칩 */
export const REC_005_기본: Story = { args: { ...member, seed: () => withResult(3) } };

/** REC-006 · 기본 (2527:42857): 보러 갈 OTT 고르기 */
export const REC_006_기본: Story = {
  args: { ...member, seed: () => withResult(3) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [first] = await canvas.findAllByRole('article', {}, WAIT);
    await userEvent.click(within(first).getByRole('button', { name: '보러 가기' }));
    await expect(await canvas.findByRole('dialog', { name: 'OTT 보러 가기' })).toBeInTheDocument();
  },
};

/** REC-006 · 기본 (2527:43126): 넷플릭스 줄에 마우스를 올린 모습. 실제 :hover는 스크립트로 켤 수 없어 키보드 포커스로 보여 준다 */
export const REC_006_기본_행호버: Story = {
  args: { ...member, seed: () => withResult(3) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [first] = await canvas.findAllByRole('article', {}, WAIT);
    await userEvent.click(within(first).getByRole('button', { name: '보러 가기' }));
    const dialog = await canvas.findByRole('dialog', { name: 'OTT 보러 가기' });
    const netflix = within(dialog).getByRole('button', { name: /넷플릭스/ });
    await userEvent.hover(netflix);
    netflix.focus();
  },
};

// ── AI 응답별 섹션 ──

/** REC-004 · 실패-관계없는 요청 (2508:37024). 답변 아래 상황 칩은 서버가 '관계없는 요청'을 알려 주지 않아 없다 */
export const REC_004_실패_관계없는요청: Story = { args: { ...member, seed: withIrrelevantRequest } };

/** REC-004 · 실패-관계없는 요청 선택 후 (2508:37515). 칩·조건 패널 대신 입력창에 상황을 적은 모습으로 대신한다 */
export const REC_004_실패_관계없는요청_선택후: Story = {
  args: { ...member, seed: withIrrelevantRequest },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // 대화를 다 읽기 전에는 첫 화면 입력창이라, 답변이 보인 뒤에 대화 중 입력창에 적는다
    await canvas.findByText(/콘텐츠 추천을 찾아 드리는 일만/, {}, WAIT);
    await userEvent.type(canvas.getByRole('textbox', { name: '메시지' }), '밥 먹으면서');
  },
};

/** REC-004 · 실패-재시도 (2509:39206) */
export const REC_004_실패_재시도: Story = {
  args: { ...member, seed: withCustomPersona },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await askAndFail(canvas, '퇴근하고 가볍게 볼 영화 추천해줘');
    await expect(canvas.getByRole('button', { name: '다시 시도' })).toBeEnabled();
  },
};

/** REC-004 · 실패-재시도 (2509:42129): 실패한 질문이 오늘 마지막 질문이었다(회원 0 / 30회) */
export const REC_004_실패_재시도_횟수소진: Story = {
  args: { ...member, seed: () => withMemberQuotaUsed(29) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await askAndFail(canvas, '퇴근하고 가볍게 볼 영화 추천해줘');
    await expect(await canvas.findByText('오늘 질문 횟수를 모두 사용했어요. 내일 다시 이용할 수 있어요.', {}, WAIT)).toBeInTheDocument();
  },
};

/** REC-004 · 실패-재시도 0회 (비회원, 첫 질문) (2509:42726). 비회원 AI 제외 합의로 이 화면 대신 로그인 화면으로 간다 */
export const REC_004_실패_재시도0회_비회원_첫질문: Story = { args: { ...guest } };

/** REC-004 · 추가 시안 1 (2509:42021): 조건에 맞는 작품이 없음. 장르 제안 칩은 서버가 주지 않아 없다 */
export const REC_004_추가시안1: Story = { args: { ...member, seed: withNoMatch } };

/** REC-005 · 실패-재시도 0회 (비회원, 질문 중) (2509:37915). 비회원 AI 제외 합의로 이 화면 대신 로그인 화면으로 간다 */
export const REC_005_실패_재시도0회_비회원_질문중: Story = { args: { ...guest } };

/** REC-005 · 결과 1편 (2509:41011) */
export const REC_005_결과1편: Story = { args: { ...member, seed: () => withResult(1) } };

/** REC-005 · 결과 1편 (2509:41586): 2편만 찾은 경우 */
export const REC_005_결과2편: Story = { args: { ...member, seed: () => withResult(2) } };

// ── 최종 ──

/** REC-001 · 기본 · Dark (최종, 2528:46309): 조건과 채팅 화면 페르소나 설정 카드 */
export const REC_001_기본_최종: Story = {
  args: { ...member, seed: withCustomPersona },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: '필터' }, WAIT));
    await userEvent.click(canvas.getByRole('button', { name: '밥 먹으면서' }));
    await userEvent.click(canvas.getByRole('button', { name: '위로받고 싶어' }));
    await userEvent.click(canvas.getByRole('button', { name: '1시간 이내' }));
    await userEvent.click(canvas.getByRole('button', { name: '필터' }));
    await expect(await canvas.findByRole('region', { name: 'AI 페르소나 설정' }, WAIT)).toBeInTheDocument();
  },
};

// ── Figma 프레임이 따로 없는 상태 (기존 Pages 스토리에서 옮김) ──

/** 회원 · 오늘 질문 횟수를 다 쓴 첫 화면 */
export const 채팅_한도초과: Story = { args: { ...member, seed: () => withMemberQuotaUsed(999) } };

/** 비회원 · 시스템 채팅 주소로 직접 접근 → 로그인 안내 (비회원 AI 제외 합의) */
export const 채팅_비회원_시작: Story = { args: { ...guest } };
