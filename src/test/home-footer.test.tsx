import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp, setupAppServer } from './app-helpers';

setupAppServer();

const COPYRIGHT = '© 2026 ureka. All rights reserved.';

describe('#77 · 메인 홈 푸터', () => {
  it('홈 하단에 이용약관·개인정보처리방침·TMDB 고지·저작권 문구와 테마 버튼이 있다', async () => {
    renderApp('/');
    expect(await screen.findByText(COPYRIGHT)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '이용약관' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '개인정보처리방침' })).toBeInTheDocument();
    expect(screen.getByText(/This product uses the TMDB API/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '라이트 모드로 전환' })).toBeInTheDocument();
  });

  it('연결할 곳이 없는 공지사항·문의하기와 임시 운영 정보는 보이지 않는다', async () => {
    renderApp('/');
    await screen.findByText(COPYRIGHT);
    expect(screen.queryByText('공지사항')).not.toBeInTheDocument();
    expect(screen.queryByText('문의하기')).not.toBeInTheDocument();
    expect(screen.queryByText(/통신판매업신고번호/)).not.toBeInTheDocument();
    expect(screen.queryByText('korea@ureka.com')).not.toBeInTheDocument();
    expect(screen.queryByText(/주소:/)).not.toBeInTheDocument();
  });

  it('이용약관을 누르면 약관 API의 서비스 이용약관 본문이 모달로 열리고 확인으로 닫힌다', async () => {
    renderApp('/');
    fireEvent.click(await screen.findByRole('button', { name: '이용약관' }));
    const dialog = await screen.findByRole('dialog', { name: '서비스 이용약관' });
    expect(await within(dialog).findByText('가짜 service 약관 본문입니다.')).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: '확인' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('개인정보처리방침을 누르면 처리방침 본문이 모달로 열리고 확인으로 닫힌다', async () => {
    renderApp('/');
    fireEvent.click(await screen.findByRole('button', { name: '개인정보처리방침' }));
    const dialog = await screen.findByRole('dialog', { name: '개인정보처리방침' });
    expect(within(dialog).getByText(/1\. 처리하는 개인정보와 목적, 보유 기간/)).toBeInTheDocument();
    expect(within(dialog).getByText(/개인정보 보호책임자: 유레카 팀/)).toBeInTheDocument();
    // 구글 로그인(AUTH-004)으로 받는 항목과 가입을 끝내지 않은 계정의 보관 기간
    expect(within(dialog).getByText(/항목: 구글 계정 식별값/)).toBeInTheDocument();
    expect(within(dialog).getByText(/7일이 지난 뒤 이메일을 포함해 삭제합니다/)).toBeInTheDocument();
    expect(within(dialog).getByText(/삭제는 정해진 주기로 하므로 7일이 지난 직후가 아닐 수 있습니다/)).toBeInTheDocument();
    expect(within(dialog).getByText(/이메일 인증과 아이디·비밀번호 찾기는 이메일로 가입한 경우에만/)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: '확인' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('테마 버튼을 누르면 라이트·다크가 바뀌고 저장된다', async () => {
    renderApp('/');
    fireEvent.click(await screen.findByRole('button', { name: '라이트 모드로 전환' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('ureka-theme')).toBe('light');

    fireEvent.click(screen.getByRole('button', { name: '다크 모드로 전환' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('ureka-theme')).toBe('dark');
  });

  it('저작권 문구를 여러 번 눌러도 홈에 머문다', async () => {
    const { router } = renderApp('/');
    const copyright = await screen.findByText(COPYRIGHT);
    for (let i = 0; i < 5; i += 1) fireEvent.click(copyright);
    expect(router.state.location.pathname).toBe('/');
  });

  it('다른 화면에는 푸터가 없다', async () => {
    renderApp('/search');
    await screen.findByRole('main');
    expect(screen.queryByText(COPYRIGHT)).not.toBeInTheDocument();
  });
});
