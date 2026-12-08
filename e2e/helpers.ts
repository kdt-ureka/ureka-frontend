import { expect, type Page } from '@playwright/test';

export const SEED = { loginId: 'ureka', password: 'ureka12345' };

export async function login(page: Page) {
  await page.goto('/login');
  await page.getByRole('button', { name: '아이디·비밀번호로 로그인' }).click();
  await page.getByLabel('아이디 또는 이메일').fill(SEED.loginId);
  await page.getByLabel('비밀번호').fill(SEED.password);
  await page.getByRole('main').getByRole('button', { name: '로그인', exact: true }).click();
  await expect(page.getByRole('heading', { name: '오늘 뭐 볼지, 고르기 어렵다면' })).toBeVisible();
}

export async function createCustomPersona(page: Page) {
  // 커스텀이 없는 회원은 추천 진입에서 바로 만들기로 간다(#54)
  await page.getByRole('button', { name: '추천받기' }).click();
  await expect(page.getByRole('heading', { name: /오늘의 컨텐츠 한 편,/ })).toBeVisible();
  await page.getByRole('button', { name: '넷플릭스' }).click();
  await page.getByRole('button', { name: '다음' }).click();
  await expect(page.getByRole('heading', { name: '내 취향에서 시작하는 추천' })).toBeVisible();
  const movieDrama = page.getByRole('button', { name: /^영화·드라마/ });
  if ((await movieDrama.getAttribute('aria-expanded')) !== 'true') await movieDrama.click();
  for (const genre of ['로맨스', '코미디', '스릴러']) await page.getByRole('button', { name: genre, exact: true }).click();
  await page.getByRole('button', { name: '다음' }).click();
  await expect(page.getByRole('heading', { name: '선호하는 국가의 컨텐츠도 놓치지 않게' })).toBeVisible();
  await page.getByRole('button', { name: '건너뛰기' }).click();
  await expect(page.getByRole('heading', { name: /오늘의 컨텐츠를 골라볼까요/ })).toBeVisible();
  await page.getByRole('button', { name: '추천받으러 가기' }).click();
  // 완료하면 방금 만든 페르소나 채팅으로 간다. 이어지는 시나리오는 홈에서 시작한다
  await expect(page).toHaveURL(/\/chat\/(?!system-)[^/]+$/);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '오늘 뭐 볼지, 고르기 어렵다면' })).toBeVisible();
}

export async function openCustomChat(page: Page) {
  // 커스텀이 있는 회원은 추천 진입에서 바로 그 채팅으로 간다(#54)
  await page.getByRole('button', { name: '추천받기' }).click();
  await expect(page).toHaveURL(/\/chat\/(?!system-)[^/]+$/);
  await expect(page.getByRole('textbox', { name: '메시지' })).toBeVisible();
}

export async function sendMessage(page: Page, text: string) {
  await page.getByRole('textbox', { name: '메시지' }).fill(text);
  await page.getByRole('button', { name: '보내기' }).click();
}

/** 다음 문서 로드부터 적용한다. 가짜 API의 실패 시나리오나 스트림 지연을 고른다 */
export async function setMockOption(page: Page, key: 'ureka.mock.scenario' | 'ureka.mock.chatDelayMs', value: string) {
  await page.evaluate(([name, option]) => localStorage.setItem(name, option), [key, value]);
}

export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}
