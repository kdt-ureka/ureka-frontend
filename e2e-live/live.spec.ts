import { expect, test, type Page } from '@playwright/test';

// 실제 백엔드(auth 8081, chat 8082, content 8083)와 추천 서비스(8000)에 붙여 확인한다. pnpm dev 위에서 돈다.
const stamp = String(Date.now()).slice(-8);
const USERNAME = `live${stamp}`;
const EMAIL = `${USERNAME}@example.com`;
const PASSWORD = 'abcde12345';
// 순수 로컬(run.sh)은 8025, 도커(ureka-local/docker)는 18025다. 도커면 MAILPIT_URL=http://127.0.0.1:18025
const MAIL = process.env.MAILPIT_URL ?? 'http://127.0.0.1:8025';

async function mailCode(email: string) {
  for (let i = 0; i < 20; i += 1) {
    const list = await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
    const first = list.messages?.[0];
    if (first) {
      const message = await (await fetch(`${MAIL}/api/v1/message/${first.ID}`)).json();
      const found = /\b\d{6}\b/.exec(message.Text ?? '');
      if (found) return found[0];
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('인증 메일이 오지 않았다');
}

const errors: string[] = [];
test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('response', (response) => {
    // 관리 서비스는 아직 없다. 공지 조회는 실패해도 배너만 숨기면 되므로 오류로 세지 않는다
    if (response.url().includes('/api/admin/')) return;
    if (response.url().includes('/api/') && response.status() >= 500) errors.push(`${response.status()} ${response.url()}`);
  });
});

async function login(page: Page) {
  await page.goto('/login?mode=password');
  await page.getByLabel('아이디 또는 이메일').fill(USERNAME);
  await page.getByLabel('비밀번호').fill(PASSWORD);
  await page.getByRole('main').getByRole('button', { name: '로그인', exact: true }).click();
  await expect(page.getByRole('heading', { name: '오늘 뭐 볼지, 고르기 어렵다면' })).toBeVisible();
}

test.describe.serial('실제 백엔드', () => {
  test('회원가입: 메일 인증, 약관, 가입 후 홈', async ({ page }) => {
    await page.goto('/signup');
    await page.getByLabel('이메일').fill(EMAIL);
    await page.getByRole('button', { name: '인증 코드 받기' }).click();
    const code = await mailCode(EMAIL);
    await page.getByLabel('인증 코드').fill(code);
    await page.getByRole('button', { name: '인증 확인' }).click();
    await expect(page.getByText('이메일 인증을 완료했어요.')).toBeVisible();
    await page.getByLabel('비밀번호').fill(PASSWORD);
    await page.getByLabel('아이디').fill(USERNAME);
    await page.getByLabel('닉네임').fill(`닉${stamp.slice(-4)}`);
    await page.getByRole('button', { name: '약관 확인하기' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('checkbox', { name: /전체 약관 동의/ }).click();
    await dialog.getByRole('button', { name: '동의하고 닫기' }).click();
    await page.getByRole('button', { name: '가입하기' }).click();
    await expect(page.getByRole('heading', { name: '오늘 뭐 볼지, 고르기 어렵다면' })).toBeVisible({ timeout: 15000 });
  });

  test('새로고침 복원과 로그아웃, 아이디 로그인', async ({ page }) => {
    await login(page);
    await page.goto('/mypage');
    await expect(page.getByRole('heading', { name: '마이페이지' })).toBeVisible({ timeout: 10000 });
    await page.reload();
    await expect(page.getByRole('heading', { name: '마이페이지' })).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('group', { name: '본 작품' })).toContainText('0');
    await page.getByRole('button', { name: '로그아웃' }).first().click();
    await page.goto('/mypage');
    await expect(page).toHaveURL(/\/login/);
  });

  test('커스텀 페르소나 생성, 채팅 스트리밍, 보러 가기, 대화 삭제', async ({ page }) => {
    await login(page);
    await page.goto('/persona');
    await page.getByRole('button', { name: '나만의 페르소나 만들기' }).click();
    await page.getByRole('button', { name: '넷플릭스' }).click();
    await page.getByRole('button', { name: '다음' }).click();
    const movie = page.getByRole('button', { name: /^영화·드라마/ });
    if ((await movie.getAttribute('aria-expanded')) !== 'true') await movie.click();
    await expect(page.getByRole('button', { name: /^애니메이션/ })).toBeDisabled();
    const chips = page.locator('[class*=genreChip]');
    await expect(chips.first()).toBeVisible();
    for (let i = 0; i < 3; i += 1) await chips.nth(i).click();
    await page.getByRole('button', { name: '다음' }).click();
    await page.getByRole('button', { name: '건너뛰기' }).click();
    await expect(page.getByRole('heading', { name: '나만의 페르소나를 만들었어요' })).toBeVisible({ timeout: 20000 });
    await page.getByRole('button', { name: '홈으로 이동' }).click();

    await page.goto('/persona');
    await page
      .getByRole('button', { name: /와 대화하기$/ })
      .first()
      .click();
    await expect(page.getByText(/\/30$/)).toBeVisible();
    await page.getByRole('textbox', { name: '메시지' }).fill('퇴근하고 가볍게 볼 거');
    await page.getByRole('button', { name: '보내기' }).click();
    await expect(page.getByRole('article').first()).toBeVisible({ timeout: 30000 });
    await expect(page.getByText('29/30')).toBeVisible();

    const popup = page.waitForEvent('popup');
    await page
      .getByRole('article')
      .first()
      .getByRole('button', { name: /보러 가기/ })
      .click();
    const picker = page.getByRole('dialog', { name: '어디서 볼까요?' });
    if (await picker.isVisible({ timeout: 1500 }).catch(() => false)) await picker.getByRole('button').first().click();
    await (await popup).close();

    await page.getByRole('button', { name: '대화 삭제' }).click();
    await page.getByRole('dialog').getByRole('button', { name: '삭제' }).click();
    await expect(page.getByText('지금 어떤 콘텐츠를 보고 싶으신가요?')).toBeVisible();

    await page.goto('/mypage');
    await expect(page.getByRole('group', { name: '본 작품' })).toContainText('1');
  });

  test('장르 추천과 별도 한도', async ({ page }) => {
    await login(page);
    await page.goto('/persona');
    await page.getByRole('button', { name: '장르로 추천받기' }).click();
    await expect(page.getByText('10/10')).toBeVisible();
    const movie = page.getByRole('button', { name: /^영화·드라마/ });
    if ((await movie.getAttribute('aria-expanded')) !== 'true') await movie.click();
    await page.locator('[class*=genreChip]').first().click();
    await page.getByRole('button', { name: '추천받기' }).click();
    await expect(page.getByRole('article').first()).toBeVisible({ timeout: 30000 });
    await expect(page.getByText('9/10')).toBeVisible();
  });

  test('검색, 인물 작품, 인기 검색어, 작품 상세', async ({ page }) => {
    await page.goto('/search');
    await page.getByRole('searchbox', { name: '검색어' }).fill('기생충');
    await page.getByRole('searchbox', { name: '검색어' }).press('Enter');
    await page
      .getByRole('link', { name: /기생충/ })
      .first()
      .click();
    await expect(page.getByRole('heading', { name: '기생충' })).toBeVisible();
    await page.goto('/search/results?q=봉');
    const person = page.getByRole('link', { name: /감독|배우/ }).first();
    if (await person.isVisible({ timeout: 3000 }).catch(() => false)) {
      await person.click();
      await expect(page).toHaveURL(/\/people\//);
    }
    await page.goto('/search');
    await expect(page.getByRole('heading', { name: '인기 검색어' })).toBeVisible();
  });

  test('비회원 채팅 한도 3회', async ({ page }) => {
    await page.goto('/chat/00000000-0000-7000-8000-000000000501');
    // 남은 횟수는 대화가 시작된 뒤 입력창 위에 보인다 (Figma REC-004·005)
    for (let i = 1; i <= 3; i += 1) {
      await page.getByRole('textbox', { name: '메시지' }).fill(`비회원 질문 ${i}`);
      await page.getByRole('button', { name: '보내기' }).click();
      await expect(page.getByText(`남은 질문 ${3 - i} / 3회`)).toBeVisible({ timeout: 30000 });
      if (i < 3) await expect(page.getByRole('textbox', { name: '메시지' })).toBeEnabled({ timeout: 30000 });
    }
    await expect(page.getByRole('textbox', { name: '메시지' })).toBeDisabled();
    await expect(page.getByText('로그인하면 계속 질문할 수 있어요')).toBeVisible();
    await expect(page.getByRole('main').getByRole('button', { name: '로그인', exact: true })).toBeVisible();
  });

  test('탈퇴', async ({ page }) => {
    await login(page);
    await page.goto('/mypage');
    await page.getByRole('button', { name: '회원 탈퇴' }).click();
    await page.getByRole('dialog').getByRole('button', { name: '탈퇴하기' }).click();
    await expect(page.getByText('탈퇴가 완료되었어요.')).toBeVisible({ timeout: 15000 });
    await page.goto('/login?mode=password');
    await page.getByLabel('아이디 또는 이메일').fill(USERNAME);
    await page.getByLabel('비밀번호').fill(PASSWORD);
    await page.getByRole('main').getByRole('button', { name: '로그인', exact: true }).click();
    await expect(page.getByRole('alert')).toBeVisible();
  });

  test('사용자 API 5xx와 페이지 오류가 없다', () => {
    expect(errors).toEqual([]);
  });
});
