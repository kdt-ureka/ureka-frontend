import { act, screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { describe, expect, it } from 'vitest';
import { resetAdminMock } from '@/mocks/adminHandlers';
import { asMember, renderApp, server, setupAppServer } from './app-helpers';
import { fail, ok } from './http-helpers';

setupAppServer();
beforeEach(() => resetAdminMock());

const open = (path = '/admin/alerts') => {
  asMember();
  return renderApp(path);
};
const row = (name: string) => screen.findByRole('row', { name: new RegExp(name) });
const detail = () => screen.findByRole('complementary', { name: '알림 상세' });

describe('감지 알림', () => {
  it('비회원은 로그인으로 보낸다', async () => {
    const { router } = renderApp('/admin/alerts');
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/login'));
  });

  it('/admin은 감지 알림으로 간다', async () => {
    const { router } = open('/admin');
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/alerts'));
  });

  it('알림 목록과 요약, 첫 알림 상세를 보여 준다', async () => {
    open();
    expect(await row('커스텀 페르소나 추천·채팅')).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(6);
    expect(screen.getByRole('group', { name: '미확인 알림' })).toHaveTextContent('2');
    expect(screen.getByRole('group', { name: '진행 중 장애' })).toHaveTextContent('확인 중 1 · 대응 중 1');
    expect(screen.getByRole('group', { name: '확인 불가 신호' })).toHaveTextContent('기본 검색');
    expect(within(await detail()).getByRole('heading', { name: '커스텀 페르소나 추천·채팅' })).toBeInTheDocument();
  });

  it('운영자 확인 상태로 거른다', async () => {
    const { user } = open();
    await user.click(await screen.findByRole('button', { name: '미확인 2' }));
    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(3));
  });

  it('확인 종료는 사유가 있어야 한다', async () => {
    const { user } = open();
    await user.click(await within(await detail()).findByRole('button', { name: '확인 종료' }));
    const dialog = await screen.findByRole('dialog', { name: '알림 확인 종료' });
    await user.click(within(dialog).getByRole('button', { name: '확인 종료' }));
    expect(await within(dialog).findByText('확인 사유를 입력해 주세요.')).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText(/확인 사유/), '영향 없음을 확인');
    await user.click(within(dialog).getByRole('button', { name: '확인 종료' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await within(await row('커스텀 페르소나 추천·채팅')).findByText('확인 완료')).toBeInTheDocument();
  });

  it('알림에서 장애를 등록하면 값을 참고로 채우고 연결한다', async () => {
    const { user, router } = open();
    await user.click(await within(await detail()).findByRole('button', { name: '장애 등록' }));
    const dialog = await screen.findByRole('dialog', { name: '장애 등록' });
    expect(within(dialog).getByLabelText(/제목/)).toHaveValue('커스텀 페르소나 추천·채팅 장애');
    expect(within(dialog).getByRole('button', { name: '커스텀 페르소나 추천·채팅' })).toHaveAttribute('aria-pressed', 'true');
    await user.type(within(dialog).getByLabelText(/확인된 영향/), '일부 요청 실패');
    await user.type(within(dialog).getByLabelText(/발생 시각/), '2026-10-26T14:30');
    await user.click(within(dialog).getByRole('button', { name: '등록' }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/admin\/incidents\/.+/));
    expect(await screen.findByRole('heading', { name: '연결 알림 1' })).toBeInTheDocument();
  });

  it('기존 장애에 연결한다', async () => {
    const { user } = open();
    await user.click(await within(await detail()).findByRole('button', { name: '기존 장애에 연결' }));
    const dialog = await screen.findByRole('dialog', { name: '기존 장애에 연결' });
    expect(within(dialog).getByRole('button', { name: '연결' })).toBeDisabled();
    await user.click(await within(dialog).findByRole('radio', { name: /검색 결과 일부 지연/ }));
    await user.click(within(dialog).getByRole('button', { name: '연결' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await within(await detail()).findByRole('link', { name: '검색 결과 일부 지연' })).toBeInTheDocument();
  });

  it('조회 실패는 빈 목록이 아니라 실패로 보여 준다', async () => {
    server.use(http.get('*/api/admin/v1/alerts', () => fail(503, 'COMMON_SERVICE_UNAVAILABLE')));
    open();
    expect(await screen.findByRole('button', { name: '다시 시도' }, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.queryByText('미확인 알림이 없습니다')).not.toBeInTheDocument();
  });

  it('고른 필터에 알림이 없으면 내역 없음을 보여 준다', async () => {
    server.use(
      http.get('*/api/admin/v1/alerts', async () => {
        const { ok } = await import('./http-helpers');
        return ok({ items: [], nextCursor: null });
      }),
    );
    open();
    expect(await screen.findByText('감지된 알림이 없습니다')).toBeInTheDocument();
  });
});

describe('장애 관리', () => {
  const INCIDENT = '/admin/incidents/incident-1';

  it('상태로 거르고 상세로 이동한다', async () => {
    const { user, router } = open('/admin/incidents');
    await user.click(await screen.findByRole('button', { name: '종료 1' }));
    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(2));
    await user.click(screen.getByRole('button', { name: '페르소나 생성 실패' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/incidents/incident-3'));
  });

  it('없는 장애는 찾을 수 없다고 안내한다', async () => {
    open('/admin/incidents/nope');
    expect(await screen.findByText('장애를 찾을 수 없어요')).toBeInTheDocument();
  });

  it('감지가 해제돼도 대응 중이면 진행 중임을 안내한다', async () => {
    open(INCIDENT);
    expect(await screen.findByText(/감지는 해제됐지만/)).toBeInTheDocument();
  });

  it('대응 상황을 바꾸면 메모가 남는다', async () => {
    const { user } = open(INCIDENT);
    await user.click(await screen.findByRole('button', { name: '대응 상황 수정' }));
    const dialog = await screen.findByRole('dialog', { name: '대응 상황 수정' });
    await user.click(within(dialog).getByRole('radio', { name: /확인 중/ }));
    await user.type(within(dialog).getByLabelText('변경 메모'), '영향 범위 재확인');
    await user.click(within(dialog).getByRole('button', { name: '저장' }));
    expect(await screen.findByText('영향 범위 재확인')).toBeInTheDocument();
  });

  it('공지를 켜면 안내 문구가 있어야 한다', async () => {
    const { user } = open(INCIDENT);
    await user.click(await screen.findByRole('button', { name: '내용 수정' }));
    const dialog = await screen.findByRole('dialog', { name: '장애 내용 수정' });
    await user.clear(within(dialog).getByLabelText(/안내 문구/));
    await user.click(within(dialog).getByRole('button', { name: '저장' }));
    expect(await within(dialog).findByText('안내 문구를 입력해 주세요.')).toBeInTheDocument();
  });

  it('저장 실패는 입력을 유지하고 다시 저장할 수 있다', async () => {
    server.use(http.patch('*/api/admin/v1/incidents/:id', () => fail(500, 'INTERNAL_ERROR')));
    const { user } = open(INCIDENT);
    await user.click(await screen.findByRole('button', { name: '내용 수정' }));
    const dialog = await screen.findByRole('dialog', { name: '장애 내용 수정' });
    const title = within(dialog).getByLabelText(/제목/);
    await user.clear(title);
    await user.type(title, '바꾼 제목');
    await user.click(within(dialog).getByRole('button', { name: '저장' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('저장하지 못했습니다');
    expect(title).toHaveValue('바꾼 제목');
  });

  it('복구 확인 후 종료하면 수정할 수 없고 메모는 남길 수 있다', async () => {
    const { user } = open(INCIDENT);
    await user.click(await screen.findByRole('button', { name: '복구 확인 후 종료' }));
    const dialog = await screen.findByRole('dialog', { name: '복구 확인 후 종료' });
    await user.type(within(dialog).getByLabelText(/확인 내용/), '정상 응답을 확인');
    await user.click(within(dialog).getByRole('button', { name: '종료' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByText(/정상 응답을 확인/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '내용 수정' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '대응 상황 수정' })).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('메모 작성'), '후속 확인');
    await user.click(screen.getByRole('button', { name: '메모 저장' }));
    expect(await screen.findByText('후속 확인')).toBeInTheDocument();
  });

  it('복구 시각은 미래일 수 없다', async () => {
    const { user } = open(INCIDENT);
    await user.click(await screen.findByRole('button', { name: '복구 확인 후 종료' }));
    const dialog = await screen.findByRole('dialog', { name: '복구 확인 후 종료' });
    const time = within(dialog).getByLabelText(/복구 확인 시각/);
    await user.clear(time);
    await user.type(time, '2099-01-01T00:00');
    await user.type(within(dialog).getByLabelText(/확인 내용/), '정상 응답을 확인');
    await user.click(within(dialog).getByRole('button', { name: '종료' }));
    expect(await within(dialog).findByText('미래 시각은 입력할 수 없어요.')).toBeInTheDocument();
  });

  it('등록 실패 후 같은 내용에는 같은 키를 쓰고 내용을 바꾸면 새 키를 쓴다', async () => {
    const keys: Array<string | null> = [];
    server.use(
      http.post('*/api/admin/v1/incidents', ({ request }) => {
        keys.push(request.headers.get('Idempotency-Key'));
        return fail(503, 'COMMON_SERVICE_UNAVAILABLE');
      }),
    );
    const { user } = open('/admin/incidents');
    await user.click(await screen.findByRole('button', { name: '장애 등록' }));
    const dialog = await screen.findByRole('dialog', { name: '장애 등록' });
    const title = within(dialog).getByLabelText(/제목/);
    await user.type(title, '로그인 지연');
    await user.click(within(dialog).getByRole('button', { name: '로그인·회원가입' }));
    await user.type(within(dialog).getByLabelText(/확인된 영향/), '일부 지연');
    await user.type(within(dialog).getByLabelText(/발생 시각/), '2026-10-26T14:30');
    const save = within(dialog).getByRole('button', { name: '등록' });
    await user.click(save);
    await within(dialog).findByRole('alert');
    await user.click(save);
    await waitFor(() => expect(keys).toHaveLength(2));
    await waitFor(() => expect(save).toBeEnabled());
    await user.type(title, ' 추가 확인');
    await user.click(save);
    await waitFor(() => expect(keys).toHaveLength(3));
    expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  it('공지 끄기 저장 후 메인으로 돌아오면 공개 배너를 숨긴다', async () => {
    const { user, router } = open('/');
    expect(await screen.findByRole('complementary', { name: '서비스 공지' })).toBeInTheDocument();
    await act(async () => {
      await router.navigate(INCIDENT);
    });
    await user.click(await screen.findByRole('button', { name: '내용 수정' }));
    const dialog = await screen.findByRole('dialog', { name: '장애 내용 수정' });
    await user.click(within(dialog).getByRole('button', { name: '끄기' }));
    await user.click(within(dialog).getByRole('button', { name: '저장' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await act(async () => {
      await router.navigate('/');
    });
    await waitFor(() => expect(screen.queryByRole('complementary', { name: '서비스 공지' })).not.toBeInTheDocument());
  });

  it('발생 시각이 없는 장애도 공지를 끄고 null 시각으로 저장할 수 있다', async () => {
    const incident = {
      incidentId: 'incident-1',
      title: '발생 시각 미확인',
      features: ['AUTH'],
      status: 'CHECKING',
      impact: '일부 로그인 요청 지연',
      occurredAt: null,
      expectedRecoveryAt: null,
      recoveredAt: null,
      userNotice: { message: '로그인이 지연되고 있습니다.', active: true },
      notes: [],
    };
    let saved: Record<string, unknown> | undefined;
    server.use(
      http.get('*/api/admin/v1/incidents/incident-1', () => ok({ incident })),
      http.patch('*/api/admin/v1/incidents/incident-1', async ({ request }) => {
        saved = (await request.json()) as Record<string, unknown>;
        Object.assign(incident, saved);
        return ok({ incident });
      }),
    );
    const { user } = open(INCIDENT);
    await user.click(await screen.findByRole('button', { name: '내용 수정' }));
    const dialog = await screen.findByRole('dialog', { name: '장애 내용 수정' });
    expect(within(dialog).getByLabelText(/발생 시각/)).toHaveValue('');
    await user.click(within(dialog).getByRole('button', { name: '끄기' }));
    await user.click(within(dialog).getByRole('button', { name: '저장' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(saved).toEqual(
      expect.objectContaining({
        occurredAt: null,
        userNotice: { message: '로그인이 지연되고 있습니다.', active: false },
      }),
    );
  });

  it('장애를 직접 등록한다', async () => {
    const { user, router } = open('/admin/incidents');
    await user.click(await screen.findByRole('button', { name: '장애 등록' }));
    const dialog = await screen.findByRole('dialog', { name: '장애 등록' });
    await user.click(within(dialog).getByRole('button', { name: '등록' }));
    expect(await within(dialog).findByText('제목을 입력해 주세요.')).toBeInTheDocument();
    expect(within(dialog).getByText('영향받는 기능을 하나 이상 골라 주세요.')).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText(/제목/), '로그인 지연');
    await user.click(within(dialog).getByRole('button', { name: '로그인·회원가입' }));
    await user.type(within(dialog).getByLabelText(/확인된 영향/), '일부 지연');
    await user.type(within(dialog).getByLabelText(/발생 시각/), '2026-10-26T14:30');
    await user.click(within(dialog).getByRole('button', { name: '등록' }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/admin\/incidents\/incident-/));
  });
});
