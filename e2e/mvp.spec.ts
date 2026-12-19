import { expect, test } from '@playwright/test';
import { createCustomPersona, expectNoHorizontalScroll, login, openCustomChat, SEED, sendMessage, setMockOption } from './helpers';

test('로그인 → 커스텀 생성 → 채팅 → 상세 → 보러 가기', async ({ page, context }) => {
  await context.route('https://example.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<title>OTT</title>' }),
  );
  await login(page);
  await createCustomPersona(page);
  await openCustomChat(page);

  await page.getByRole('button', { name: '밥 먹으면서' }).click();
  await expect(page.getByRole('textbox', { name: '메시지' })).toHaveValue('밥 먹으면서');
  await page.getByRole('button', { name: '보내기' }).click();

  await expect(page.getByText('요청하신 분위기에 맞는 작품을 골라 봤어요.')).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(3);
  await expect(page.getByText('남은 질문 29 / 30회')).toBeVisible();

  await page.getByRole('article').first().getByRole('button', { name: '작품 상세보기' }).click();
  await expect(page.getByRole('heading', { name: '동네 한 바퀴 식당' })).toBeVisible();

  const clickRecorded = page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const timer = setInterval(() => {
          const state = JSON.parse(localStorage.getItem('ureka.mock.state') ?? '{}') as { watched?: unknown[] };
          if (state.watched?.length) {
            clearInterval(timer);
            resolve();
          }
        }, 20);
      }),
  );
  await page.getByRole('button', { name: '보러 가기', exact: true }).click();
  const [popup] = await Promise.all([context.waitForEvent('page'), page.getByRole('button', { name: /넷플릭스\s*에서 보기/ }).click()]);
  await expect(popup).toHaveURL('https://example.com/watch/netflix');
  await clickRecorded;
  expect(await popup.evaluate(() => window.opener)).toBeNull();
});

test('AI 추천 진입: 비회원은 로그인 안내 후 회원 규칙으로 돌아온다', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '추천받기' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText('로그인하면 나만의 AI 페르소나에게 추천받을 수 있어요.')).toBeVisible();
  await page.getByLabel('아이디', { exact: true }).fill(SEED.loginId);
  await page.getByLabel('비밀번호').fill(SEED.password);
  await page.getByRole('main').getByRole('button', { name: '로그인', exact: true }).click();
  // 커스텀이 없으므로 선택 화면 없이 만들기로 간다
  await expect(page).toHaveURL(/\/persona\/setup\/ott$/);
  await expect(page.getByRole('heading', { name: /오늘의 컨텐츠 한 편,/ })).toBeVisible();
  // 1단계에는 이전이 없고, 닫기(X)가 있다(#163)
  await expect(page.getByRole('button', { name: '이전' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '온보딩 닫기' })).toBeVisible();
});

test('AI 추천 진입: 커스텀이 있으면 /persona를 새로고침해도 그 채팅으로 간다', async ({ page }) => {
  await login(page);
  await createCustomPersona(page);
  // goto는 문서를 새로 읽으므로 로그인 복원부터 다시 하는 새로고침·직접 접근과 같다
  await page.goto('/persona');
  await expect(page).toHaveURL(/\/chat\/(?!system-)[^/]+$/);
  await expect(page.getByRole('textbox', { name: '메시지' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'AI 페르소나 선택' })).toHaveCount(0);
});

// 비회원 AI 추천은 1차 범위 밖(#54 합의). 시스템 페르소나 주소로 직접 와도 채팅을 열지 않는다
test('비회원이 시스템 채팅 주소로 직접 오면 로그인으로 안내한다', async ({ page }) => {
  await page.goto('/chat/system-rekkang');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText('로그인하면 나만의 AI 페르소나와 대화할 수 있어요.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: '메시지' })).toHaveCount(0);
});

test('회원이 서버 한도 초과를 받으면 질문을 입력창에 되돌린다', async ({ page }) => {
  await login(page);
  await createCustomPersona(page);
  await setMockOption(page, 'ureka.mock.scenario', 'limit');
  await openCustomChat(page);
  await sendMessage(page, '영화 추천');
  await expect(page.getByText('오늘 질문 횟수를 모두 사용했어요. 내일 다시 이용할 수 있어요.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: '메시지' })).toHaveValue('영화 추천');
  await expect(page.getByRole('textbox', { name: '메시지' })).toBeDisabled();
});

test('검색 → 결과 → 상세, 최근 검색어 재검색과 삭제', async ({ page }) => {
  await login(page);
  await page.getByRole('navigation', { name: '주 메뉴' }).getByRole('button', { name: '검색' }).click();
  await page.getByRole('searchbox', { name: '검색어' }).fill('데드라인');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/search\/results\?q=/);
  await page.getByRole('link', { name: /데드라인/ }).click();
  await expect(page.getByRole('heading', { name: '데드라인' })).toBeVisible();

  await page.getByRole('navigation', { name: '주 메뉴' }).getByRole('button', { name: '검색' }).click();
  await page.getByRole('button', { name: '데드라인', exact: true }).click();
  await expect(page).toHaveURL(/\/search\/results\?q=/);
  await page.goBack();
  await page.getByRole('button', { name: '데드라인 삭제' }).click();
  await expect(page.getByText('최근 검색어가 없어요.')).toBeVisible();
});

test('새로고침해도 로그인이 복원되고 로그인 화면을 거치지 않는다', async ({ page }) => {
  await login(page);
  await page.goto('/mypage');
  await expect(page.getByRole('heading', { name: '마이페이지' })).toBeVisible();

  const visited: string[] = [];
  await page.exposeFunction('reportPath', (path: string) => visited.push(path));
  await page.addInitScript(() => {
    const report = () => (window as unknown as { reportPath?: (path: string) => void }).reportPath?.(location.pathname);
    const replaceState = history.replaceState.bind(history);
    history.replaceState = (...args) => {
      replaceState(...args);
      report();
    };
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: '마이페이지' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('button', { name: '회원 탈퇴' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '반가워요, 오늘 뭘 볼지, 바로 골라드릴게요!' })).toHaveCount(0);
  expect(visited).not.toContain('/login');
  await expect(page).toHaveURL(/\/mypage$/);
});

test('스트리밍 도중 떠나면 취소하고 돌아와도 다시 전송되지 않는다', async ({ page }) => {
  await login(page);
  await createCustomPersona(page);
  await setMockOption(page, 'ureka.mock.chatDelayMs', '300');
  await openCustomChat(page);
  const posts: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().endsWith('/chat-requests')) posts.push(request.url());
  });
  await sendMessage(page, '영화');
  await expect(page.getByRole('status', { name: '답변을 만드는 중' })).toBeVisible();
  await page.getByRole('navigation', { name: '주 메뉴' }).getByRole('button', { name: '홈' }).click();
  await expect(page.getByRole('heading', { name: '오늘 뭐 볼지, 고르기 어렵다면' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('textbox', { name: '메시지' })).toBeVisible();
  await expect(page.getByText('영화', { exact: true })).toBeVisible();
  expect(posts).toHaveLength(1);
});

test('답변 실패 시 안내와 재시도를 보여주고 성공으로 이어진다', async ({ page }) => {
  await login(page);
  await createCustomPersona(page);
  await setMockOption(page, 'ureka.mock.scenario', 'ai-timeout');
  await openCustomChat(page);
  await sendMessage(page, '영화');
  await expect(page.getByText('잠시 문제가 생겼어요. 다시 시도해 주세요.')).toBeVisible();
  await expect(page.getByText('다시 보낸 질문이 접수되면 1회가 차감돼요.')).toBeVisible();
  await setMockOption(page, 'ureka.mock.scenario', 'success');
  await page.getByRole('button', { name: '다시 시도' }).click();
  await expect(page.getByRole('article')).toHaveCount(3);
  await expect(page.getByText('남은 질문 28 / 30회')).toBeVisible();
});

test('로그인·회원가입 뒤로가기는 진입 직전 화면으로 돌아간다', async ({ page }) => {
  await page.goto('/search?entry=auth');
  await page.getByRole('link', { name: '로그인', exact: true }).click();
  await page.getByRole('link', { name: '회원가입', exact: true }).click();
  await expect(page).toHaveURL(/\/signup$/);
  await page.getByRole('button', { name: '뒤로가기' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole('button', { name: '뒤로가기' }).click();
  await expect(page).toHaveURL(/\/search\?entry=auth$/);

  await page.goto('/find-id');
  await page.getByRole('link', { name: '회원가입하기' }).click();
  await page.getByRole('button', { name: '뒤로가기' }).click();
  await expect(page).toHaveURL(/\/find-id$/);
});

test('회원가입 주소로 바로 접속하면 뒤로가기로 로그인과 홈을 연다', async ({ page }) => {
  await page.goto('/signup');
  await page.getByRole('button', { name: '뒤로가기' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole('button', { name: '뒤로가기' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('회원가입 후 홈으로 가고 로그아웃할 수 있다', async ({ page }) => {
  await page.goto('/signup');
  await page.getByLabel('이메일').fill('new@example.com');
  await page.getByRole('button', { name: '인증 코드 받기' }).click();
  await page.getByLabel('인증 코드').fill('123456');
  await page.getByRole('button', { name: '인증 확인' }).click();
  await expect(page.getByText('이메일 인증을 완료했어요.')).toBeVisible();
  await page.getByLabel('비밀번호').fill('abcde12345');
  await page.getByLabel('아이디').fill('newuser');
  await page.getByLabel('닉네임', { exact: true }).fill('새회원');
  await page.getByRole('checkbox', { name: /전체 약관 동의/ }).check({ force: true });
  await page.getByRole('button', { name: '가입하기' }).click();
  await expect(page.getByRole('heading', { name: '오늘 뭐 볼지, 고르기 어렵다면' })).toBeVisible();
  await page.getByRole('button', { name: '로그아웃' }).click();
  await expect(page.getByText('로그아웃했어요.')).toBeVisible();
});

test.describe('320px', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test('펼친 메뉴는 내용을 밀지 않고 덮으며 이동하면 닫힌다', async ({ page }) => {
    await page.goto('/search');
    await expect(page.getByRole('main')).not.toBeEmpty();
    const width = await page.getByRole('main').evaluate((main) => main.clientWidth);
    await page.getByRole('button', { name: '사이드바 펼치기' }).click();
    await expect(page.getByRole('button', { name: '메뉴 닫기' })).toBeVisible();
    await expectNoHorizontalScroll(page);
    expect(await page.getByRole('main').evaluate((main) => main.clientWidth)).toBe(width);
    await page.getByRole('button', { name: '홈' }).click();
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('button', { name: '메뉴 닫기' })).toHaveCount(0);
  });

  test('새 메시지와 답변이 입력 영역에 가려지지 않는다', async ({ page }) => {
    await login(page);
    await createCustomPersona(page);
    await openCustomChat(page);
    await sendMessage(page, '첫 질문');
    await expect(page.getByRole('article')).toHaveCount(3);
    await sendMessage(page, '둘째 질문');
    await expect(page.getByRole('article')).toHaveCount(6);
    const log = page.getByRole('log');
    await expect
      .poll(() =>
        log.evaluate((node) => {
          const footer = document.querySelector('footer')?.getBoundingClientRect().top ?? 0;
          const atEnd = node.scrollHeight - node.scrollTop - node.clientHeight < 2;
          return atEnd && node.getBoundingClientRect().bottom <= footer + 1;
        }),
      )
      .toBe(true);
  });

  test('다른 창에 다녀와도 대화가 두 번 보이지 않는다', async ({ page }) => {
    await login(page);
    await createCustomPersona(page);
    await openCustomChat(page);
    await sendMessage(page, '한 번만');
    await expect(page.getByRole('article')).toHaveCount(3);
    await page.evaluate(() => {
      window.dispatchEvent(new Event('visibilitychange'));
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(300);
    await expect(page.getByRole('article')).toHaveCount(3);
    await expect(page.getByText('한 번만')).toHaveCount(1);
  });

  test('모든 화면에서 가로 스크롤이 없다', async ({ page }) => {
    for (const path of ['/', '/login', '/signup', '/search', '/search/results?q=한', '/contents/content-1', '/nope']) {
      await page.goto(path);
      await expect(page.getByRole('main')).not.toBeEmpty();
      await expectNoHorizontalScroll(page);
    }
    await login(page);
    await expectNoHorizontalScroll(page);
    await page.goto('/persona');
    await expect(page.getByRole('button', { name: '넷플릭스' })).toBeVisible();
    await expectNoHorizontalScroll(page);
    await page.getByRole('button', { name: '넷플릭스' }).click();
    await page.getByRole('button', { name: '다음' }).click();
    await expect(page.getByRole('button', { name: '로맨스' })).toBeVisible();
    await expectNoHorizontalScroll(page);
    for (const genre of ['로맨스', '코미디', '스릴러']) await page.getByRole('button', { name: genre, exact: true }).click();
    await page.getByRole('button', { name: '다음' }).click();
    await expect(page.getByRole('button', { name: '국가 상관없어요' })).toBeVisible();
    await expectNoHorizontalScroll(page);
    await page.getByRole('button', { name: '완료' }).click();
    await page.getByRole('button', { name: '추천받으러 가기' }).click();
    await expect(page).toHaveURL(/\/chat\/(?!system-)[^/]+$/);
    await page.goto('/mypage');
    await expect(page.getByRole('main').getByRole('button', { name: '회원 탈퇴' })).toBeVisible();
    await expectNoHorizontalScroll(page);
    await page.goto('/persona');
    await expect(page.getByRole('textbox', { name: '메시지' })).toBeVisible();
    await sendMessage(page, '영화');
    await expect(page.getByRole('article')).toHaveCount(3);
    await expectNoHorizontalScroll(page);
  });
});

test('관리자 콘솔: 알림에서 장애를 등록하고 복구 확인 후 종료한다', async ({ page }) => {
  await login(page);
  await page.goto('/admin/alerts');
  const panel = page.getByRole('complementary', { name: '알림 상세' });
  await panel.getByRole('button', { name: '장애 등록' }).click();
  const form = page.getByRole('dialog', { name: '장애 등록' });
  await form.getByLabel(/확인된 영향/).fill('일부 요청 실패');
  await form.getByLabel(/발생 시각/).fill('2026-10-26T14:30');
  await form.getByRole('button', { name: '등록' }).click();
  await expect(page).toHaveURL(/\/admin\/incidents\/incident-/);
  await page.getByRole('button', { name: '복구 확인 후 종료' }).click();
  const recovery = page.getByRole('dialog', { name: '복구 확인 후 종료' });
  await recovery.getByLabel(/확인 내용/).fill('정상 응답 확인');
  await recovery.getByRole('button', { name: '종료' }).click();
  await expect(page.getByRole('button', { name: '내용 수정' })).toHaveCount(0);
});

test.describe('관리자 콘솔 320px', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test('가로 스크롤이 없고 등록 창을 끝까지 볼 수 있다', async ({ page }) => {
    await login(page);
    for (const path of ['/admin/alerts', '/admin/incidents', '/admin/incidents/incident-1']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoHorizontalScroll(page);
    }
    await page.goto('/admin/incidents');
    await page.getByRole('button', { name: '장애 등록' }).click();
    const form = page.getByRole('dialog', { name: '장애 등록' });
    await form.getByRole('button', { name: '등록' }).scrollIntoViewIfNeeded();
    await expect(form.getByRole('button', { name: '등록' })).toBeInViewport();
  });
});
