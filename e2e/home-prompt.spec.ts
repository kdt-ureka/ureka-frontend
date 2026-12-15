import { expect, test } from '@playwright/test';
import { login } from './helpers';

const prompt = '혼자 볼 예능 추천해 줘';
const oldId = 'home-repro-existing';

test('홈 질문을 기존 대화가 있는 상태에서 전송한다 (#141)', async ({ page }, testInfo) => {
  await login(page);
  await page.evaluate((id) => {
    const key = 'ureka.mock.state';
    const state = JSON.parse(localStorage.getItem(key) ?? '{}');
    const owner = state.currentUserId;
    if (!owner) throw new Error('로그인 상태를 찾을 수 없습니다.');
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
    state.conversations = [
      {
        conversationId: id,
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
      },
    ];
    localStorage.setItem(key, JSON.stringify(state));
  }, oldId);
  await page.reload();
  await page.getByRole('textbox', { name: '추천받고 싶은 내용' }).fill(prompt);
  await page.getByRole('button', { name: '추천받기' }).click();
  await expect(page.getByText(prompt, { exact: true })).toBeVisible();
  await expect(page.getByText('요청하신 분위기에 맞는 작품을 골라 봤어요.')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('01-before-home-prompt.png'), fullPage: true });
  await expect(page).toHaveURL(new RegExp('/chat/conversations/' + oldId + '$'));
});
