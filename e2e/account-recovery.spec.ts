import { expect, test, type Page, type TestInfo } from '@playwright/test';

const EMAIL = 'example@eureka.com';
const PASSWORD = 'NewPassword123!';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.addInitScript(() => {
    // MSW 시험 계정. 실제 계정·인증값이 아니다.
    localStorage.setItem(
      'ureka.mock.state',
      JSON.stringify({
        users: [
          {
            userId: 'recovery-user',
            username: 'eureka_wonjae',
            nickname: '확인용',
            email: 'example@eureka.com',
            password: 'OldPassword123!',
          },
        ],
        currentUserId: null,
      }),
    );
  });
});

async function shot(page: Page, info: TestInfo, name: string) {
  await page.evaluate(() => document.fonts.ready);
  const card = page.getByRole('heading', { level: 1 }).locator('..').locator('..');
  await card.screenshot({ path: info.outputPath(`${name}.png`) });
}
async function issue(page: Page, path: string) {
  await page.goto(path);
  await page.getByLabel('이메일', { exact: true }).fill(EMAIL);
  await page.getByRole('button', { name: '인증 코드 받기' }).click();
  await expect(page.getByLabel('인증 코드', { exact: true })).toBeVisible();
}
async function confirm(page: Page, label: string) {
  await page.getByLabel('인증 코드', { exact: true }).fill('123456');
  await page.getByRole('button', { name: label, exact: true }).click();
}

test('아이디 찾기에서 같은 인증으로 비밀번호 재설정을 끝내고 로그인한다', async ({ page }, info) => {
  await page.goto('/login?mode=password');
  await page.getByRole('main').getByRole('link', { name: '아이디 찾기', exact: true }).click();
  await page.getByLabel('이메일', { exact: true }).fill(EMAIL);
  await shot(page, info, '01-email');
  await page.getByRole('button', { name: '인증 코드 받기' }).click();
  await page.getByLabel('인증 코드', { exact: true }).fill('123456');
  await shot(page, info, '02-code');
  await page.getByRole('button', { name: '아이디 찾기', exact: true }).click();
  await expect(page.getByRole('heading', { name: '아이디를 찾았어요' })).toBeVisible();
  await expect(page.getByText('eureka_wonjae', { exact: true })).toBeVisible();
  await shot(page, info, '03-result');
  await page.getByRole('button', { name: '비밀번호 재설정하기' }).click();
  await expect(page.getByLabel('새 비밀번호', { exact: true })).toBeVisible();
  await expect(page.getByLabel('인증 코드', { exact: true })).toHaveCount(0);
  await page.getByLabel('새 비밀번호', { exact: true }).fill(PASSWORD);
  await shot(page, info, '04-password');
  await page.getByLabel('새 비밀번호 확인', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: '비밀번호 바꾸기' }).click();
  await expect(page.getByText(/비밀번호를 바꿨어요/)).toBeVisible();
  await expect(page.getByLabel('아이디', { exact: true })).toBeVisible();
  await shot(page, info, '05-login');
  await page.getByLabel('아이디', { exact: true }).fill('eureka_wonjae');
  await page.getByLabel('비밀번호', { exact: true }).fill(PASSWORD);
  await page.getByRole('main').getByRole('button', { name: '로그인', exact: true }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { name: '오늘 뭐 볼지 고민된다면, 골라드릴게요.', exact: true })).toBeVisible();
});

test('직접 재설정의 비밀번호 형식과 확인 불일치를 안내한다', async ({ page }, info) => {
  await issue(page, '/reset-password');
  await confirm(page, '다음');
  await page.getByLabel('새 비밀번호', { exact: true }).fill('short');
  await page.getByRole('button', { name: '비밀번호 바꾸기' }).click();
  await expect(page.getByText('10~64자, 영문·숫자·특수문자 중 2종류 이상으로 입력해 주세요.')).toBeVisible();
  await shot(page, info, 'password-format');
  await page.getByLabel('새 비밀번호', { exact: true }).fill(PASSWORD);
  await page.getByLabel('새 비밀번호 확인', { exact: true }).fill('different123!');
  await page.getByRole('button', { name: '비밀번호 바꾸기' }).click();
  await expect(page.getByText('비밀번호가 일치하지 않아요.')).toBeVisible();
  await shot(page, info, 'password-mismatch');
});

test('코드 오류와 재요청 제한을 보여 준다', async ({ page }, info) => {
  await issue(page, '/find-id');
  await page.getByLabel('인증 코드', { exact: true }).fill('000000');
  await page.getByRole('button', { name: '아이디 찾기', exact: true }).click();
  await expect(page.getByText('인증 코드가 맞지 않아요. 다시 확인해 주세요.')).toBeVisible();
  await shot(page, info, 'code-mismatch');
  await page.getByRole('button', { name: '다시 보내기' }).click();
  await expect(page.getByRole('alert')).toHaveText('잠시 후 다시 시도해 주세요. 인증 코드는 1분에 한 번 받을 수 있어요.');
  await shot(page, info, 'resend-limit');
});

test('결과 화면에서 인증이 만료되면 이메일 인증부터 다시 한다', async ({ page }, info) => {
  await issue(page, '/find-id');
  await confirm(page, '아이디 찾기');
  await expect(page.getByRole('heading', { name: '아이디를 찾았어요' })).toBeVisible();
  await page.evaluate(() => {
    const now = Date.now();
    Date.now = () => now + 301_000;
  });
  await expect(page.getByRole('alert')).toContainText('인증 시간이 지났어요');
  await shot(page, info, 'expired');
  await page.getByRole('button', { name: '이메일 인증 다시 하기' }).click();
  await expect(page.getByRole('button', { name: '인증 코드 받기' })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('이메일', { exact: true })).toBeVisible();
  await expect(page.getByText('eureka_wonjae', { exact: true })).toHaveCount(0);
});
