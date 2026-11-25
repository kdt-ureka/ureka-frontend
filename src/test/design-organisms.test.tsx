import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { OttLinkRow, ShortsInfo } from '@/components/molecules';
import { BotCheckDialog, OttWatchModal, QuotaBanner, RecFeedback, ShortsPlayer } from '@/components/organisms';

describe('Figma 디자인시스템 큰 부품', () => {
  it('OttLinkRow는 서비스 이름과 에서 보기를 한 버튼으로 읽는다', () => {
    render(<OttLinkRow service="netflix" />);
    expect(screen.getByRole('button', { name: '넷플릭스에서 보기' })).toBeInTheDocument();
  });

  it('OttWatchModal은 고른 시청처 id를 넘기고 닫기로 닫는다', async () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();
    render(
      <OttWatchModal
        open
        options={[
          { id: 'a', service: 'tving' },
          { id: 'b', service: 'netflix' },
        ]}
        onSelect={onSelect}
        onClose={onClose}
      />,
    );
    expect(screen.getByRole('dialog', { name: 'OTT 보러 가기' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '넷플릭스에서 보기' }));
    expect(onSelect).toHaveBeenCalledWith('b');
    await userEvent.click(screen.getByRole('button', { name: '닫기' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('OttWatchModal은 이동 준비 중이면 행을 누를 수 없다', () => {
    render(<OttWatchModal open busy options={[{ id: 'a', service: 'tving' }]} onSelect={() => {}} onClose={() => {}} />);
    expect(screen.getByRole('button', { name: '티빙에서 보기' })).toBeDisabled();
  });

  it('BotCheckDialog는 체크박스가 그려지기 전 불러오는 중을 알린다', () => {
    render(<BotCheckDialog open loading onClose={() => {}} />);
    expect(screen.getByText('불러오는 중…')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: '확인 칸 불러오는 중' })).toBeInTheDocument();
  });

  it('BotCheckDialog는 제목과 위젯 자리를 보여 주고 취소로 닫는다', async () => {
    const onClose = vi.fn();
    render(<BotCheckDialog open onClose={onClose} />);
    expect(screen.getByRole('dialog', { name: '사람인지 확인해 주세요' })).toBeInTheDocument();
    expect(screen.getByText('서비스 이용을 위해 간단한 확인이 필요합니다.')).toBeInTheDocument();
    expect(screen.queryByText('불러오는 중…')).not.toBeInTheDocument();
    expect(screen.getByTestId('bot-check-widget')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '취소' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('ShortsInfo는 더 보기와 접기를 오간다', async () => {
    render(<ShortsInfo title="출근은 내일" description="줄거리" />);
    const toggle = screen.getByRole('button', { name: '더 보기' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    expect(screen.getByRole('button', { name: '접기' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('ShortsPlayer는 진행률을 0~100으로 자른다', () => {
    render(<ShortsPlayer info={{ title: 'A', description: 'B' }} progress={1.5} />);
    expect(screen.getByRole('slider', { name: '재생 위치' })).toHaveAttribute('aria-valuenow', '100');
  });

  it('QuotaBanner는 onClose가 있을 때만 닫기를 보여준다', async () => {
    const onClose = vi.fn();
    const { rerender } = render(<QuotaBanner />);
    expect(screen.queryByRole('button', { name: '배너 닫기' })).not.toBeInTheDocument();
    rerender(<QuotaBanner onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: '배너 닫기' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('RecFeedback은 별로예요일 때만 이유를 묻고, 같은 이유를 다시 누르면 해제한다', async () => {
    const onReason = vi.fn();
    const { rerender } = render(<RecFeedback value="liked" />);
    expect(screen.queryByRole('group', { name: '어떤 점이 아쉬웠어요?' })).not.toBeInTheDocument();
    rerender(<RecFeedback value="disliked" reason="취향이 아니에요" onReason={onReason} />);
    await userEvent.click(screen.getByRole('button', { name: '취향이 아니에요' }));
    expect(onReason).toHaveBeenCalledWith(null);
  });
});
