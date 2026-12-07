import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, onTestFinished } from 'vitest';
import { endpoints, type Persona } from '@/app/api/contract';
import { sessionStore } from '@/app/api/session';
import { GUEST_RECOMMEND_NOTICE } from '@/features/persona/PersonaEntryPage';
import { catalogs } from '@/mocks/data';
import { mockState } from '@/mocks/state';
import { setupStore } from '@/features/persona/setupStore';
import { asMember, renderApp, server, setupAppServer } from './app-helpers';

setupAppServer();

const custom: Persona = {
  personaId: 'custom-1',
  type: 'CUSTOM',
  name: '나의 렉캉이',
  description: '내 취향',
  preferences: { genreIds: ['genre-romance', 'genre-comedy', 'genre-thriller'], ottProviderIds: ['netflix'], eraIds: [] },
};

const serverError = (status = 500, code = 'INTERNAL_ERROR', details: unknown[] = []) =>
  HttpResponse.json({ error: { code, message: 'x', details }, meta: {} }, { status });

function withCustom() {
  asMember();
  mockState.customPersonas['mock-user'] = structuredClone(custom);
}

type User = ReturnType<typeof renderApp>['user'];

async function pickGenres(user: User, names: string[]) {
  const genreTypeByName: Record<string, string> = {
    로맨스: '영화·드라마',
    코미디: '영화·드라마',
    스릴러: '영화·드라마',
    액션: '영화·드라마',
    판타지: '애니메이션',
    토크: '예능',
  };
  for (const name of names) {
    const type = genreTypeByName[name];
    if (type) {
      const header = await screen.findByRole('button', { name: new RegExp(`^${type}`) });
      if (header.getAttribute('aria-expanded') !== 'true') await user.click(header);
    }
    await user.click(await screen.findByRole('button', { name }));
  }
}

/** 지나간 주소를 모두 모은다. 잠깐이라도 로그인으로 튀었는지, 같은 곳을 반복했는지 본다 */
function visited(router: ReturnType<typeof renderApp>['router']) {
  const paths = [router.state.location.pathname];
  const stop = router.subscribe((state) => {
    if (paths.at(-1) !== state.location.pathname) paths.push(state.location.pathname);
  });
  onTestFinished(stop);
  return paths;
}

describe('AI 추천 진입 (선택 화면 없음, #54)', () => {
  it('비회원은 안내와 함께 로그인으로 가고, 로그인하면 회원 규칙으로 이어진다', async () => {
    const { user, router } = renderApp('/persona');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(await screen.findByText(GUEST_RECOMMEND_NOTICE)).toBeInTheDocument();
    // 비회원에게는 목록을 읽지 않으므로 비회원 토큰도 받지 않는다
    expect(sessionStore.getState().guestToken).toBeNull();

    await user.click(await screen.findByRole('button', { name: '아이디·비밀번호로 로그인' }));
    await user.type(await screen.findByLabelText(/아이디 또는 이메일/), 'ureka');
    await user.type(screen.getByLabelText(/비밀번호/), 'ureka12345');
    await user.click(screen.getByRole('button', { name: '로그인' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/ott'));
  });

  it('커스텀이 있는 회원이 로그인하면 그 채팅으로 돌아온다', async () => {
    mockState.customPersonas['mock-user'] = structuredClone(custom);
    const { user, router } = renderApp('/persona');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    await user.click(await screen.findByRole('button', { name: '아이디·비밀번호로 로그인' }));
    await user.type(await screen.findByLabelText(/아이디 또는 이메일/), 'ureka');
    await user.type(screen.getByLabelText(/비밀번호/), 'ureka12345');
    await user.click(screen.getByRole('button', { name: '로그인' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/chat/custom-1'));
    expect(await screen.findByRole('heading', { name: '나의 렉캉이' })).toBeInTheDocument();
  });

  // 시스템 채팅 주소로 왔다가 로그인해도 그 주소로 돌아가지 않는다. 회원 규칙(채팅 또는 만들기)을 따른다
  async function loginFromSystemChat() {
    const { user, router } = renderApp('/chat/system-rekkang');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    await user.click(await screen.findByRole('button', { name: '아이디·비밀번호로 로그인' }));
    await user.type(await screen.findByLabelText(/아이디 또는 이메일/), 'ureka');
    await user.type(screen.getByLabelText(/비밀번호/), 'ureka12345');
    await user.click(screen.getByRole('button', { name: '로그인' }));
    return router;
  }

  it('시스템 채팅 주소에서 로그인한 커스텀 없는 회원은 만들기 1단계로 간다', async () => {
    const router = await loginFromSystemChat();
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/ott'));
  });

  it('시스템 채팅 주소에서 로그인한 커스텀 있는 회원은 그 채팅으로 간다', async () => {
    mockState.customPersonas['mock-user'] = structuredClone(custom);
    const router = await loginFromSystemChat();
    await waitFor(() => expect(router.state.location.pathname).toBe('/chat/custom-1'));
    expect(await screen.findByRole('heading', { name: '나의 렉캉이' })).toBeInTheDocument();
  });

  it('커스텀이 없는 회원은 만들기 1단계로 간다', async () => {
    asMember();
    const { router } = renderApp('/persona');
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/ott'));
  });

  it('커스텀이 있는 회원은 그 페르소나 채팅으로 간다', async () => {
    withCustom();
    const { router } = renderApp('/persona');
    await waitFor(() => expect(router.state.location.pathname).toBe('/chat/custom-1'));
    expect(await screen.findByRole('heading', { name: '나의 렉캉이' })).toBeInTheDocument();
  });

  it('새로고침처럼 로그인 복원 중에 열려도 비회원으로 판단하지 않는다', async () => {
    withCustom();
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    server.use(
      http.post(`*${endpoints.tokenRefresh}`, async () => {
        await held;
      }),
    );
    const { router } = renderApp('/persona');
    const paths = visited(router);
    expect(await screen.findByRole('status')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/persona');
    release();
    await waitFor(() => expect(router.state.location.pathname).toBe('/chat/custom-1'));
    expect(paths).not.toContain('/login');
    expect(paths).not.toContain('/persona/setup/ott');
  });

  it('목록 조회 실패는 만들기로 보내지 않고 오류와 재시도를 보여 준다', async () => {
    withCustom();
    let failing = true;
    server.use(http.get(`*${endpoints.personas}`, () => (failing ? serverError() : undefined)));
    const { user, router } = renderApp('/persona');
    const paths = visited(router);
    expect(await within(await screen.findByRole('main')).findByRole('alert')).toHaveTextContent('잠시 문제가 생겼어요');
    expect(router.state.location.pathname).toBe('/persona');
    failing = false;
    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/chat/custom-1'));
    expect(paths).not.toContain('/persona/setup/ott');
  });

  it('선택 화면과 시스템 페르소나 진입은 보이지 않는다', async () => {
    asMember();
    const { router } = renderApp('/persona');
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/ott'));
    expect(screen.queryByRole('heading', { name: 'AI 페르소나 선택' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '렉캉이와 대화하기' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '장르로 추천받기' })).not.toBeInTheDocument();
  });

  it.each([
    ['홈 CTA', '/', '추천받기'],
    ['검색', '/search', '물어보러 가기'],
  ])('%s도 같은 규칙으로 이동한다', async (_, start, label) => {
    withCustom();
    const { user, router } = renderApp(start);
    // 검색 화면은 도우미를 눌러야 ‘물어보러 가기’ 카드가 열린다
    if (start === '/search') await user.click(await screen.findByRole('button', { name: 'AI 페르소나에게 물어보기' }));
    await user.click(await screen.findByRole('button', { name: new RegExp(`^${label}`) }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/chat/custom-1'));
  });

  it('사이드바도 같은 규칙으로 이동한다', async () => {
    asMember();
    const { user, router } = renderApp('/mypage');
    const nav = await screen.findByRole('navigation', { name: '주 메뉴' });
    await user.click(within(nav).getByRole('button', { name: /AI 페르소나/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/ott'));
  });

  it('만들기 1단계의 이전은 진입으로 되돌아가 반복하지 않고 홈으로 간다', async () => {
    asMember();
    const { user, router } = renderApp('/persona');
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/ott'));
    await user.click(await screen.findByRole('button', { name: '이전' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('채팅의 찾을 수 없음에서 진입 규칙으로 한 번만 이동한다', async () => {
    asMember();
    const { user, router } = renderApp('/chat/unknown-persona');
    await user.click(await screen.findByRole('button', { name: '내 AI 페르소나로 가기' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/ott'));
  });
});

describe('커스텀 3단계 설정', () => {
  it('OTT는 디자인 순서로 표시하고 이용 중인 OTT가 없으면 빈 목록으로 진행한다', async () => {
    asMember();
    server.use(
      http.get(`*${endpoints.catalogs}`, () =>
        HttpResponse.json({
          data: { ...catalogs, otts: [{ ottProviderId: 'etc', label: '기타' }, ...[...catalogs.otts].reverse()] },
        }),
      ),
    );
    const { user, router } = renderApp('/persona/setup/ott');
    const noOtt = await screen.findByRole('button', { name: '이용중인 OTT가 없어요' });
    const options = screen.getAllByRole('button', { pressed: false }).map((option) => option.textContent);
    expect(options.slice(-8)).toEqual(['넷플릭스', '티빙', '쿠팡플레이', '디즈니+', '웨이브', '왓챠', '라프텔', '이용중인 OTT가 없어요']);
    const tving = screen.getByRole('button', { name: '티빙' });
    await user.click(tving);
    await user.click(noOtt);
    expect(tving).toHaveAttribute('aria-pressed', 'false');
    expect(noOtt).toHaveAttribute('aria-pressed', 'true');
    await user.click(tving);
    expect(noOtt).toHaveAttribute('aria-pressed', 'false');
    await user.click(noOtt);
    await user.click(screen.getByRole('button', { name: '다음' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/genres'));
    expect(setupStore.getState().ottProviderIds).toEqual([]);
    await user.click(await screen.findByRole('button', { name: '이전' }));
    expect(await screen.findByRole('button', { name: '이용중인 OTT가 없어요', pressed: true })).toBeInTheDocument();
  });

  it('다 좋아해요는 선택 가능한 세부 장르를 한 번에 선택하고 다시 누르면 해제한다', async () => {
    asMember();
    setupStore.setState({ ottConfirmed: true, genreIds: ['genre-romance'] });
    const { user } = renderApp('/persona/setup/genres');
    const selectAll = await screen.findByRole('button', { name: '다 좋아해요', pressed: false });
    expect(screen.queryByText(/장르는 모두 합쳐 3개 이상 골라주세요/)).not.toBeInTheDocument();
    await user.click(selectAll);
    const availableTypeIds = catalogs.contentTypes.filter((type) => type.available).map((type) => type.contentTypeId);
    expect(setupStore.getState().genreIds).toEqual(
      catalogs.genres.filter((genre) => availableTypeIds.includes(genre.contentTypeId)).map((genre) => genre.id),
    );
    expect(selectAll).toHaveAttribute('aria-pressed', 'true');
    await user.click(selectAll);
    expect(setupStore.getState().genreIds).toEqual([]);
    await user.click(screen.getByRole('button', { name: '다음' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('장르를 3개 이상 골라 주세요.');
  });
  it('Step 01은 하나도 고르지 않으면 다음으로 넘어가지 않는다', async () => {
    asMember();
    const { user } = renderApp('/persona/setup/ott');
    const next = await screen.findByRole('button', { name: '다음' });
    expect(next).toBeDisabled();
    await user.click(await screen.findByRole('button', { name: /넷플릭스/ }));
    expect(next).toBeEnabled();
    await user.click(screen.getByRole('button', { name: /넷플릭스/ }));
    expect(next).toBeDisabled();
    await user.click(screen.getByRole('button', { name: '이용중인 OTT가 없어요' }));
    expect(next).toBeEnabled();
  });

  it('OTT 0개, 장르 3개, 시대 건너뛰기로 생성하고 완료 후 홈으로 간다', async () => {
    asMember();
    const { user, router } = renderApp('/persona/setup/ott');
    expect(await screen.findByText('AI페르소나 시작하기')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: '이용중인 OTT가 없어요' }));
    await user.click(await screen.findByRole('button', { name: '다음' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/genres'));
    await pickGenres(user, ['로맨스', '코미디', '스릴러']);
    await user.click(screen.getByRole('button', { name: '다음' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/era'));
    await user.click(await screen.findByRole('button', { name: '건너뛰기' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/done'));
    expect(mockState.customPersonas['mock-user'].preferences).toEqual({
      genreIds: ['genre-romance', 'genre-comedy', 'genre-thriller'],
      ottProviderIds: [],
      eraIds: [],
    });
    await user.click(await screen.findByRole('button', { name: '완료하고 시작하기' }));
    // PD 플로우: 신규도 방금 만든 페르소나 채팅으로 간다
    const createdId = mockState.customPersonas['mock-user'].personaId;
    await waitFor(() => expect(router.state.location.pathname).toBe(`/chat/${createdId}`));
  });

  it('장르가 3개 미만이면 다음으로 가지 않고 안내한다', async () => {
    asMember();
    setupStore.setState({ ottConfirmed: true });
    const { user, router } = renderApp('/persona/setup/genres');
    await pickGenres(user, ['로맨스', '코미디']);
    await user.click(screen.getByRole('button', { name: '다음' }));
    expect(await screen.findByText('장르를 3개 이상 골라 주세요.')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/persona/setup/genres');
  });

  it('장르 합계는 유형을 넘나들어 센다', async () => {
    asMember();
    setupStore.setState({ ottConfirmed: true });
    const { user, router } = renderApp('/persona/setup/genres');
    await pickGenres(user, ['로맨스']);
    await user.click(screen.getByRole('button', { name: '애니메이션' }));
    await pickGenres(user, ['판타지']);
    await user.click(screen.getByRole('button', { name: '예능' }));
    await pickGenres(user, ['토크']);
    await user.click(screen.getByRole('button', { name: '다음' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/era'));
  });

  it('선택을 해제할 수 있고 OTT와 시대 선택이 생성에 반영된다', async () => {
    asMember();
    const { user } = renderApp('/persona/setup/ott');
    await user.click(await screen.findByRole('button', { name: '넷플릭스' }));
    await user.click(screen.getByRole('button', { name: '티빙' }));
    await user.click(screen.getByRole('button', { name: '티빙' }));
    await user.click(screen.getByRole('button', { name: '다음' }));
    await pickGenres(user, ['로맨스', '코미디', '스릴러', '액션']);
    await user.click(screen.getByRole('button', { name: '액션' }));
    await user.click(screen.getByRole('button', { name: '다음' }));
    expect(await screen.findByText('조금만 더 알려주세요')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: /2010년대/ }));
    await user.click(screen.getByRole('button', { name: '다음' }));
    await waitFor(() => expect(mockState.customPersonas['mock-user']).toBeDefined());
    expect(mockState.customPersonas['mock-user'].preferences).toEqual({
      genreIds: ['genre-romance', 'genre-comedy', 'genre-thriller'],
      ottProviderIds: ['netflix'],
      eraIds: ['era-2010'],
    });
  });

  it("시대는 '상관없어요'와 특정 시대를 함께 고를 수 없고, 특정 시대끼리는 여러 개 고른다", async () => {
    asMember();
    const { user } = renderApp('/persona/setup/ott');
    await user.click(await screen.findByRole('button', { name: '이용중인 OTT가 없어요' }));
    await user.click(screen.getByRole('button', { name: '다음' }));
    await pickGenres(user, ['로맨스', '코미디', '스릴러']);
    await user.click(screen.getByRole('button', { name: '다음' }));
    await user.click(await screen.findByRole('button', { name: /2010년대/ }));
    await user.click(screen.getByRole('button', { name: /2000년대/ }));
    await user.click(screen.getByRole('button', { name: '상관없어요' }));
    await user.click(screen.getByRole('button', { name: /2020년대/ }));
    await user.click(screen.getByRole('button', { name: /1990년대/ }));
    await user.click(screen.getByRole('button', { name: '다음' }));
    await waitFor(() => expect(mockState.customPersonas['mock-user']).toBeDefined());
    expect(mockState.customPersonas['mock-user']?.preferences?.eraIds).toEqual(['era-2020', 'era-1990']);
  });

  it("'상관없어요'를 고르면 고른 특정 시대를 모두 해제한다", async () => {
    asMember();
    const { user } = renderApp('/persona/setup/ott');
    await user.click(await screen.findByRole('button', { name: '이용중인 OTT가 없어요' }));
    await user.click(screen.getByRole('button', { name: '다음' }));
    await pickGenres(user, ['로맨스', '코미디', '스릴러']);
    await user.click(screen.getByRole('button', { name: '다음' }));
    await user.click(await screen.findByRole('button', { name: /2010년대/ }));
    await user.click(screen.getByRole('button', { name: /2000년대/ }));
    await user.click(screen.getByRole('button', { name: '상관없어요' }));
    await user.click(screen.getByRole('button', { name: '다음' }));
    await waitFor(() => expect(mockState.customPersonas['mock-user']).toBeDefined());
    expect(mockState.customPersonas['mock-user']?.preferences?.eraIds).toEqual(['era-any']);
  });

  it('장르 없이 시대 단계로 바로 오면 장르 단계로 돌려보낸다', async () => {
    asMember();
    const { router } = renderApp('/persona/setup/era');
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/genres'));
  });

  it('이미 커스텀이 있으면 다시 설정하기가 아닌 한 설정 대신 그 채팅으로 보낸다', async () => {
    withCustom();
    const { router } = renderApp('/persona/setup/ott');
    await waitFor(() => expect(router.state.location.pathname).toBe('/chat/custom-1'));
  });

  it('생성 실패 시 머물며 같은 멱등 키로 재시도한다', async () => {
    asMember();
    const keys: Array<string | null> = [];
    let failing = true;
    server.use(
      http.post(`*${endpoints.personas}`, ({ request }) => {
        keys.push(request.headers.get('Idempotency-Key'));
        if (failing) return serverError(502, 'AI_UPSTREAM_ERROR');
        return undefined;
      }),
    );
    setupStore.setState({ ottConfirmed: true });
    const { user, router } = renderApp('/persona/setup/genres');
    await pickGenres(user, ['로맨스', '코미디', '스릴러']);
    await user.click(screen.getByRole('button', { name: '다음' }));
    await user.click(await screen.findByRole('button', { name: '다음' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('잠시 문제가 생겼어요');
    expect(router.state.location.pathname).toBe('/persona/setup/era');
    failing = false;
    await user.click(screen.getByRole('button', { name: '다음' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/done'));
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
  });

  it('서버가 이미 있다고 하면 그 채팅으로 안내한다', async () => {
    asMember();
    server.use(
      http.post(`*${endpoints.personas}`, () => {
        mockState.customPersonas['mock-user'] = structuredClone(custom);
        return serverError(409, 'PERSONA_CUSTOM_EXISTS');
      }),
    );
    setupStore.setState({ ottConfirmed: true });
    const { user, router } = renderApp('/persona/setup/genres');
    await pickGenres(user, ['로맨스', '코미디', '스릴러']);
    await user.click(screen.getByRole('button', { name: '다음' }));
    await user.click(await screen.findByRole('button', { name: '다음' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/chat/custom-1'));
  });

  it('선택지를 불러오지 못하면 재시도를 보여준다', async () => {
    asMember();
    server.use(http.get(`*${endpoints.catalogs}`, () => serverError()));
    renderApp('/persona/setup/ott');
    expect(await screen.findByRole('button', { name: '다시 시도' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '다음' })).not.toBeInTheDocument();
  });
});

describe('다시 설정하기 (#92)', () => {
  it('다시 설정하기의 1단계에서 이전을 누르면 원래 채팅으로 돌아간다', async () => {
    withCustom();
    const { user, router } = renderApp('/chat/custom-1');
    const settings = await screen.findByRole('region', { name: 'AI 페르소나 설정' });
    await user.click(within(settings).getByRole('button', { name: '다시 설정하기' }));
    await user.click(await screen.findByRole('button', { name: '다음' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/genres'));
    await user.click(await screen.findByRole('button', { name: '이전' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/ott'));
    await user.click(await screen.findByRole('button', { name: '이전' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/chat/custom-1'));
    expect(await screen.findByRole('textbox', { name: '메시지' })).toBeVisible();
  });

  it('채팅 화면 설정 카드의 다시 설정하기는 저장된 취향을 고른 채 1단계로 간다', async () => {
    withCustom();
    const { user, router } = renderApp('/chat/custom-1');
    const settings = await screen.findByRole('region', { name: 'AI 페르소나 설정' });
    await user.click(within(settings).getByRole('button', { name: '다시 설정하기' }));
    expect(router.state.location.pathname).toBe('/persona/setup/ott');
    expect(await screen.findByRole('button', { name: /넷플릭스/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /티빙/ })).toHaveAttribute('aria-pressed', 'false');
  });

  it('1·2·3단계를 거치면 새로 만들지 않고 기존 페르소나를 고친 뒤 완료 화면을 지나 채팅으로 간다', async () => {
    withCustom();
    let created = false;
    server.use(
      http.post(`*${endpoints.personas}`, () => {
        created = true;
        return undefined;
      }),
    );
    const { user, router } = renderApp('/chat/custom-1');
    await user.click(
      within(await screen.findByRole('region', { name: 'AI 페르소나 설정' })).getByRole('button', { name: '다시 설정하기' }),
    );
    await user.click(await screen.findByRole('button', { name: /티빙/ }));
    await user.click(screen.getByRole('button', { name: '다음' }));
    // 저장된 장르 3개가 이미 골라져 있어 바로 다음으로 넘어간다
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/genres'));
    await user.click(await screen.findByRole('button', { name: '다음' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/era'));
    await user.click(await screen.findByRole('button', { name: '다음' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/done'));
    expect(mockState.customPersonas['mock-user'].preferences?.ottProviderIds).toEqual(['netflix', 'tving']);
    expect(created).toBe(false);
    await user.click(screen.getByRole('button', { name: '완료하고 시작하기' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/chat/custom-1'));
  });

  it('OTT 없이 만든 페르소나는 다시 설정하기에서 ‘이용중인 OTT가 없어요’가 골라져 있다', async () => {
    withCustom();
    mockState.customPersonas['mock-user'].preferences = { ...custom.preferences!, ottProviderIds: [] };
    const { user } = renderApp('/chat/custom-1');
    await user.click(
      within(await screen.findByRole('region', { name: 'AI 페르소나 설정' })).getByRole('button', { name: '다시 설정하기' }),
    );
    expect(await screen.findByRole('button', { name: '이용중인 OTT가 없어요' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '다음' })).toBeEnabled();
  });

  it('처음 만든 뒤 완료 화면에서 이전으로 갔다가 다시 완료해도 그 페르소나 채팅으로 간다', async () => {
    withCustom();
    const { user, router } = renderApp('/persona/setup/done');
    await user.click(await screen.findByRole('button', { name: '이전' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/era'));
    await user.click(await screen.findByRole('button', { name: '다음' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/persona/setup/done'));
    await user.click(await screen.findByRole('button', { name: '완료하고 시작하기' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/chat/custom-1'));
  });

  it('완료 화면에서 이름을 바꾼다', async () => {
    withCustom();
    const { user, router } = renderApp('/persona/setup/done');
    const input = await screen.findByLabelText('페르소나 이름');
    expect(input).toHaveValue('나의 렉캉이');
    await user.clear(input);
    await user.type(input, ' 새 이름 ');
    await user.click(screen.getByRole('button', { name: '완료하고 시작하기' }));
    await waitFor(() => expect(mockState.customPersonas['mock-user'].name).toBe('새 이름'));
    await waitFor(() => expect(router.state.location.pathname).toBe('/chat/custom-1'));
  });

  it('완료 화면에서 이름이 비면 저장하지 않고 안내한다', async () => {
    withCustom();
    const { user, router } = renderApp('/persona/setup/done');
    await user.clear(await screen.findByLabelText('페르소나 이름'));
    await user.click(screen.getByRole('button', { name: '완료하고 시작하기' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('이름을 입력해 주세요.');
    expect(router.state.location.pathname).toBe('/persona/setup/done');
    expect(mockState.customPersonas['mock-user'].name).toBe('나의 렉캉이');
  });

  it('페르소나 관리 주소는 없는 페이지다', async () => {
    withCustom();
    renderApp('/persona/manage');
    expect(await screen.findByText('페이지를 찾을 수 없어요')).toBeInTheDocument();
  });
});
