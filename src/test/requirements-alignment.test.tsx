import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ApiError, classifyApiError } from '@/app/api/ApiError';
import { endpoints } from '@/app/api/contract';
import { RecCard, SIDEBAR_MENU } from '@/components/organisms';

const card = { title: '작품', meta: '영화', plot: '줄거리', reason: '이유', services: [] };

describe('ureka API 명세서 v1.0', () => {
  it('서비스별 경로를 쓴다', () => {
    expect(endpoints.guestTokens).toBe('/api/auth/v1/guest-tokens');
    expect(endpoints.tokenRefresh).toBe('/api/auth/v1/token/refresh');
    expect(endpoints.logout).toBe('/api/auth/v1/logout');
    expect(endpoints.chatRequests('p1')).toBe('/api/chat/v1/personas/p1/chat-requests');
    expect(endpoints.chatRequest('c1')).toBe('/api/chat/v1/chat-requests/c1');
  });

  it('입력 오류는 400 COMMON_INVALID_INPUT이다', () => {
    expect(classifyApiError(new ApiError({ status: 400, code: 'COMMON_INVALID_INPUT', message: 'm' }))).toBe('validation');
  });

  it('일일 한도는 CHAT_DAILY_LIMIT_EXCEEDED다', () => {
    expect(classifyApiError(new ApiError({ status: 429, code: 'CHAT_DAILY_LIMIT_EXCEEDED', message: 'm' }))).toBe('quota');
  });
});

describe('요구사항 261026_v0.0.1', () => {
  it('최종 HIFI 사이드바의 사용자 메뉴 순서를 유지한다', () => {
    expect(SIDEBAR_MENU.map((item) => item.label)).toEqual(['홈', 'AI 페르소나 추천', '숏츠', '검색', '평가', '마이페이지']);
  });

  it('REC-005: 외부 평점이 없어도 카드를 보여주고 별점을 지어내지 않는다', () => {
    render(<RecCard {...card} rating={null} />);
    expect(screen.getByRole('heading', { name: '작품' })).toBeInTheDocument();
    expect(screen.queryByText('null')).not.toBeInTheDocument();
  });

  it.each(['single', 'result'] as const)('REC-008: %s 카드는 반응 데이터가 없어도 빈 상태를 보여준다', (variant) => {
    render(<RecCard {...card} rating={null} variant={variant} />);
    expect(screen.getByText('아직 반응 데이터가 없습니다')).toBeInTheDocument();
  });
});
