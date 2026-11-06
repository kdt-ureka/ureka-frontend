import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Button, Checkbox, Chip, Toggle } from '@/components/atoms';
import { AccordionHeader, CheckboxField, RatingInput, TextField } from '@/components/molecules';
import { ChatComposer, Pagination, RecCard, RecFeedback, Sidebar, Stepper } from '@/components/organisms';

describe('atoms', () => {
  it('Button은 기본이 type=button이고 disabled면 클릭이 안 된다', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        시작
      </Button>,
    );
    const button = screen.getByRole('button', { name: '시작' });
    expect(button).toHaveAttribute('type', 'button');
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('Checkbox는 바뀐 값을 넘긴다', async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox aria-label="동의" onCheckedChange={onCheckedChange} />);
    await userEvent.click(screen.getByRole('checkbox', { name: '동의' }));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('Toggle은 switch 역할로 반대 값을 넘긴다', async () => {
    const onChange = vi.fn();
    render(<Toggle label="알림" on onChange={onChange} />);
    const toggle = screen.getByRole('switch', { name: '알림' });
    expect(toggle).toBeChecked();
    await userEvent.click(toggle);
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it('Chip은 selected일 때만 눌린 상태다', () => {
    render(
      <>
        <Chip state="selected">액션</Chip>
        <Chip state="excluded">공포</Chip>
      </>,
    );
    expect(screen.getByRole('button', { name: '액션' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '공포 제외됨' })).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('molecules', () => {
  it('TextField는 라벨과 오류 문구를 입력창에 연결한다', () => {
    render(<TextField label="이메일" helper="안내" error="형식 오류" />);
    const input = screen.getByRole('textbox', { name: '이메일' });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('형식 오류');
    expect(screen.queryByText('안내')).not.toBeInTheDocument();
  });

  it('CheckboxField는 라벨을 눌러도 바뀐다', async () => {
    const onCheckedChange = vi.fn();
    render(<CheckboxField label="제외" onCheckedChange={onCheckedChange} />);
    await userEvent.click(screen.getByText('제외'));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('RatingInput은 같은 별을 다시 누르면 0으로 돌아간다', async () => {
    const onChange = vi.fn();
    render(<RatingInput value={3} onChange={onChange} />);
    await userEvent.click(screen.getByRole('radio', { name: '4점' }));
    expect(onChange).toHaveBeenLastCalledWith(4);
    await userEvent.click(screen.getByRole('radio', { name: '3점' }));
    expect(onChange).toHaveBeenLastCalledWith(0);
  });

  it('AccordionHeader는 펼침 상태를 알린다', () => {
    render(<AccordionHeader title="종류" expanded />);
    expect(screen.getByRole('button', { name: '종류' })).toHaveAttribute('aria-expanded', 'true');
  });
});

describe('organisms', () => {
  it('Pagination은 양 끝에서 이전·다음을 막고 번호를 넘긴다', async () => {
    const onChange = vi.fn();
    render(<Pagination page={1} total={10} onChange={onChange} />);
    expect(screen.getByRole('button', { name: '이전 페이지' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: '다음 페이지' }));
    expect(onChange).toHaveBeenCalledWith(2);
    expect(screen.getAllByRole('button', { name: /페이지$/ })).toHaveLength(7);
  });

  it('Pagination은 마지막 페이지에서도 5칸 창을 유지한다', () => {
    render(<Pagination page={10} total={10} />);
    expect(screen.getByRole('button', { name: '6페이지' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '10페이지' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: '다음 페이지' })).toBeDisabled();
  });

  it('Stepper는 current 기준으로 단계 상태를 나눈다', () => {
    const { container } = render(<Stepper current={2} />);
    expect(container.querySelectorAll('[aria-current="step"]')).toHaveLength(1);
    expect(container.querySelector('[aria-current="step"]')).toHaveTextContent('2');
  });

  it('RecFeedback은 같은 값을 다시 누르면 해제한다', async () => {
    const onChange = vi.fn();
    render(<RecFeedback value="liked" onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: '좋아요' }));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('Sidebar는 비회원이면 프로필을 숨기고 접으면 메뉴 이름을 aria-label로 유지한다', () => {
    const { rerender } = render(
      <MemoryRouter>
        <Sidebar page="home" />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('button', { name: '로그아웃' })).not.toBeInTheDocument();
    rerender(
      <MemoryRouter>
        <Sidebar page="search" collapsed />
      </MemoryRouter>,
    );
    expect(screen.getByRole('button', { name: '검색' })).toHaveAttribute('aria-current', 'page');
    expect(screen.queryByText('ureka')).not.toBeInTheDocument();
  });

  it('RecCard는 onDismiss가 있을 때만 거절 버튼을 보여준다', () => {
    const props = { title: 'A', rating: '4', meta: 'm', plot: 'p', reason: 'r', services: [] };
    const { rerender } = render(<RecCard {...props} />);
    expect(screen.queryByRole('button', { name: '추천 안받을래요' })).not.toBeInTheDocument();
    rerender(<RecCard {...props} onDismiss={() => {}} />);
    expect(screen.getByRole('button', { name: '추천 안받을래요' })).toBeInTheDocument();
  });

  it('ChatComposer는 공백을 막고 앞뒤 공백을 지워 보낸다', async () => {
    const onSubmit = vi.fn();
    function Harness() {
      const [value, setValue] = useState('');
      return <ChatComposer value={value} onChange={setValue} onSubmit={onSubmit} />;
    }
    render(<Harness />);
    const input = screen.getByRole('textbox', { name: '메시지' });
    await userEvent.type(input, '   ');
    expect(screen.getByRole('button', { name: '보내기' })).toBeDisabled();
    await userEvent.type(input, '영화 추천 {Enter}');
    expect(onSubmit).toHaveBeenCalledWith('영화 추천');
  });
});
