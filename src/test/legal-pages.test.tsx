import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { endpoints } from '@/app/api/contract';
import { PRIVACY_POLICY_TITLE } from '@/features/home/privacyPolicy';
import { terms as mockTerms } from '@/mocks/data';
import { renderApp, server, setupAppServer } from './app-helpers';
import { fail } from './http-helpers';
import { http } from 'msw';

setupAppServer();

describe('약관 단독 주소', () => {
  it('/privacy는 로그인 없이 푸터 팝업과 같은 개인정보처리방침을 보여 준다', async () => {
    const { router } = renderApp('/privacy');
    expect(await screen.findByRole('heading', { level: 1, name: PRIVACY_POLICY_TITLE })).toBeInTheDocument();
    expect(screen.getByText(/시행일 2026년 12월 20일/)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/privacy');
  });

  it('/terms는 로그인 없이 약관 API의 서비스 이용약관 본문을 보여 준다', async () => {
    const service = mockTerms.find((term) => term.code === 'SERVICE')!;
    const { router } = renderApp('/terms');
    expect(await screen.findByRole('heading', { level: 1, name: service.title })).toBeInTheDocument();
    expect(screen.getByText(service.body.slice(0, 20), { exact: false })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/terms');
  });

  it('/terms 약관을 불러오지 못하면 다시 시도할 수 있게 안내한다', async () => {
    server.use(http.get(`*${endpoints.terms}`, () => fail(500, 'INTERNAL_ERROR')));
    renderApp('/terms');
    expect(await screen.findByRole('button', { name: /다시/ })).toBeInTheDocument();
  });
});
