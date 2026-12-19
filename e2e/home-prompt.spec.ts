import { expect, test, type Page } from '@playwright/test';
import { SEED } from './helpers';

const prompt = '혼자 볼 예능 추천해 줘';
const oldId = 'home-repro-existing';

async function homeWithConversations(page: Page, { member = true, count = 1 } = {}) {
  await page.addInitScript(({ id, member, count }) => {
    if (sessionStorage.getItem('home-prompt-seeded')) return;
    sessionStorage.setItem('home-prompt-seeded', 'true');
    const key = 'ureka.mock.state';
    const state = JSON.parse(localStorage.getItem(key) ?? '{}');
    const owner = 'mock-user';
    state.currentUserId = member ? owner : null;
    const stamp = new Date().toISOString();
    state.customPersonas = {
      [owner]: {
        personaId: 'home-repro-persona',
        type: 'CUSTOM',
        name: '테스트',
        description: null,
        preferences: { genreIds: [], ottProviderIds: [], eraIds: [] },
      },
    };
    state.conversations = Array.from({ length: count }, (_, index) => ({
      conversationId: index === 0 ? id : id + '-' + index,
      personaId: 'home-repro-persona',
      title: '기존 공포 영화 대화',
      personaType: 'CUSTOM',
      owner,
      lastMessageAt: stamp,
      updatedAt: stamp,
      messages: [
        {
          messageId: 'old-message',
          role: 'USER',
          status: 'COMPLETED',
          text: '공포 영화 추천해 줘',
          recommendation: null,
          createdAt: stamp,
        },
      ],
    }));
    localStorage.setItem(key, JSON.stringify(state));
  }, { id: oldId, member, count });
  await page.goto('/');
}

async function sendFromHome(page: Page) {
  await page.getByRole('textbox', { name: '추천받고 싶은 내용' }).fill(prompt);
  await page.getByRole('button', { name: '추천받기' }).click();
}

async function expectNewConversation(page: Page) {
  await expect(page.getByText('요청하신 분위기에 맞는 작품을 골라 봤어요.')).toBeVisible();
  await expect(page.getByRole('log', { name: '대화' }).getByText(prompt, { exact: true })).toHaveCount(1);
  await expect(page).toHaveURL(/\/chat\/conversations\/(?!new$|home-repro-existing$)[^/]+$/);
  await expect
    .poll(async () =>
      page.evaluate(({ id, text }) => {
        const state = JSON.parse(localStorage.getItem('ureka.mock.state') ?? '{}');
        const conversations = state.conversations as Array<{ conversationId: string; messages: Array<{ text: string }> }>;
        const inOldConversation = conversations.find((conversation) => conversation.conversationId === id)?.messages ?? [];
        const matchingMessages = conversations.flatMap((conversation) => conversation.messages).filter((message) => message.text === text);
        return { originalUnchanged: inOldConversation.length === 1, count: matchingMessages.length, conversations: conversations.length };
      }, { id: oldId, text: prompt }),
    )
    .toEqual({ originalUnchanged: true, count: 1, conversations: 2 });
}

test('홈 질문은 기존 대화와 분리해 한 번만 전송한다 (#141)', async ({ page }, testInfo) => {
  await homeWithConversations(page);
  await sendFromHome(page);
  await expectNewConversation(page);
  await page.screenshot({ path: testInfo.outputPath('02-after-home-prompt.png'), fullPage: true });
});

test('빈 홈 입력은 최근 대화로 이동한다 (#141)', async ({ page }) => {
  await homeWithConversations(page);
  await page.getByRole('button', { name: '추천받기' }).click();
  await expect(page).toHaveURL(new RegExp('/chat/conversations/' + oldId + '$'));
});

test('대화가 10개이면 안내하고 홈 질문을 입력창에 남긴다 (#141)', async ({ page }) => {
  await homeWithConversations(page, { count: 10 });
  await sendFromHome(page);
  await expect(page.getByText(/대화가 10개 있어요/).first()).toBeVisible();
  await expect(page.getByRole('textbox', { name: '메시지' })).toHaveValue(prompt);
  await expect(page).toHaveURL(/\/chat\/conversations\/new$/);
});

test('비회원이 홈 질문으로 로그인해도 새 대화에 보낸다 (#141)', async ({ page }) => {
  await homeWithConversations(page, { member: false });
  await sendFromHome(page);
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('아이디', { exact: true }).fill(SEED.loginId);
  await page.getByLabel('비밀번호').fill(SEED.password);
  await page.getByRole('main').getByRole('button', { name: '로그인', exact: true }).click();
  await expectNewConversation(page);
});
